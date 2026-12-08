const HOST = "smtp.hostinger.com";
const PORT = 465;
const SENDER = "hello@muffindata.online";
const CRLF = "\r\n";
const bytes = new TextEncoder();
const maxReplyBytes = 16 * 1024;

function base64(value) {
  let result = "";
  for (const byte of bytes.encode(value)) result += String.fromCharCode(byte);
  return btoa(result);
}

function mailbox(value) {
  if (typeof value !== "string" || value.length > 254) return false;
  const [local, domain, ...extra] = value.split("@");
  return extra.length === 0 && local.length <= 64 &&
    /^[A-Za-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[A-Za-z0-9!#$%&'*+\-/=?^_`{|}~]+)*$/.test(local) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(domain ?? "");
}

export function validSmtpMessage(message) {
  return /^[A-Za-z0-9_-]{8,80}$/.test(message?.outreach_id ?? "") && mailbox(message.to) &&
    typeof message.subject === "string" && !!message.subject.trim() && !/[\u0000-\u001f\u007f]/.test(message.subject) &&
    bytes.encode(message.subject).length <= 512 &&
    typeof message.text === "string" && !!message.text.trim() && bytes.encode(message.text).length <= 32 * 1024;
}

function encodedSubject(subject) {
  const words = [];
  let word = "";
  for (const character of subject) {
    if (bytes.encode(word + character).length > 42) {
      words.push(word);
      word = "";
    }
    word += character;
  }
  words.push(word);
  return words.map((part) => "=?UTF-8?B?" + base64(part) + "?=").join(CRLF + " ");
}

function formatMessage(message, reference, now) {
  const plainText = message.text.replace(/\r\n|\r|\n/g, CRLF);
  const content = base64(plainText).match(/.{1,76}/g).join(CRLF);
  return [
    "From: Muffin Data <" + SENDER + ">",
    "To: <" + message.to + ">",
    "Subject: " + encodedSubject(message.subject),
    "Date: " + now.toUTCString().replace("GMT", "+0000"),
    "Message-ID: <" + reference + "@muffindata.online>",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    content,
    ".",
    "",
  ].join(CRLF);
}

class SmtpRejection extends Error {
  constructor(code, stage) {
    super("smtp_rejected");
    this.code = code;
    this.stage = stage;
  }
}

function smtpReplies(reader, bounded) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  return async (expected, stage) => {
    let used = 0;
    let code;
    const lines = [];
    for (;;) {
      const end = pending.indexOf(CRLF);
      if (end < 0) {
        const { value, done } = await bounded(reader.read());
        if (done || used + pending.length + value.length > maxReplyBytes) throw new Error("invalid_smtp_reply");
        pending += decoder.decode(value, { stream: true });
        continue;
      }
      const line = pending.slice(0, end);
      pending = pending.slice(end + 2);
      used += end + 2;
      const fields = /^([2-5]\d\d)(?:([ -])(.*))?$/.exec(line);
      if (used > maxReplyBytes || lines.length >= 40 || line.length > 510 || !fields) throw new Error("invalid_smtp_reply");
      const [, replyCode, delimiter, value] = fields;
      if (code && replyCode !== code) throw new Error("invalid_smtp_multiline");
      code = replyCode;
      lines.push(value ?? "");
      if (delimiter === "-") continue;
      const status = Number(code);
      if (status >= 400) throw new SmtpRejection(status, stage);
      if (!expected.includes(status)) throw new Error("unexpected_smtp_reply");
      return lines;
    }
  };
}

async function authenticate(capabilities, password, command) {
  const mechanisms = capabilities.flatMap((line) => {
    const match = /^AUTH[ =](.+)$/i.exec(line);
    return match ? match[1].toUpperCase().split(/\s+/) : [];
  });
  if (mechanisms.includes("PLAIN")) {
    await command("AUTH PLAIN " + base64("\0" + SENDER + "\0" + password), [235], "auth");
  } else if (mechanisms.includes("LOGIN")) {
    await command("AUTH LOGIN", [334], "auth");
    await command(base64(SENDER), [334], "auth");
    await command(base64(password), [235], "auth");
  } else {
    throw new Error("unsupported_smtp_auth");
  }
}

export async function sendSmtp(connect, message, password, { timeoutMs = 15_000, now = new Date() } = {}) {
  const reference = message.outreach_id;
  let socket;
  let timer;
  let transmitting = false;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("smtp_timeout")), timeoutMs);
  });
  const bounded = (operation) => Promise.race([operation, deadline]);
  try {
    socket = connect({ hostname: HOST, port: PORT }, { secureTransport: "on" });
    socket.closed.catch(() => {});
    await bounded(socket.opened);
    const reply = smtpReplies(socket.readable.getReader(), bounded);
    const writer = socket.writable.getWriter();
    const command = async (line, codes, stage) => {
      await bounded(writer.write(bytes.encode(line + CRLF)));
      return reply(codes, stage);
    };
    await reply([220], "greeting");
    const capabilities = await command("EHLO muffindata.online", [250], "ehlo");
    await authenticate(capabilities, password, command);
    await command("MAIL FROM:<" + SENDER + ">", [250], "sender");
    await command("RCPT TO:<" + message.to + ">", [250, 251], "recipient");
    await command("DATA", [354], "data");
    // Base64 MIME lines never start with a dot. Once transmission begins, a lost
    // reply can mean the provider accepted the message.
    transmitting = true;
    await bounded(writer.write(bytes.encode(formatMessage(message, reference, now))));
    await reply([250], "acceptance");
    try { await command("QUIT", [221], "quit"); } catch { /* The server already accepted DATA. */ }
    return { status: "accepted", reference };
  } catch (error) {
    if (error instanceof SmtpRejection) {
      return {
        status: error.code < 500 ? "temporary_rejection" : "permanent_rejection",
        reference, stage: error.stage, smtp_code: error.code,
      };
    }
    return { status: transmitting ? "ambiguous" : "temporary_rejection", reference };
  } finally {
    clearTimeout(timer);
    if (socket) {
      try { socket.close().catch(() => {}); } catch { /* The outcome is already determined. */ }
    }
  }
}
