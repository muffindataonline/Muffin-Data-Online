import { readBoundedJson, sha256 } from "./mail-http.js";
import { WRITTEN_REVIEW_PREFIX } from './written-reply-once.js';
import { CAMPAIGN } from './outreach-governance.js';

const origin = "https://api.mail.hostinger.com";
export const commercialSender = "hello@muffindata.online";
const encoding = new TextEncoder();
const referencePattern = /^[a-z0-9_-]{8,80}$/i;
const resourcePattern = /^[a-z0-9_-]{1,128}$/i;
export const validMessageId = (id) => typeof id === "string" && /^<[^<>\s\x00-\x1f\x7f]{1,250}>$/.test(id);
export const validContentHash = (hash) => typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash);

export function validCommercialMessage(value) {
  if (typeof value?.outreach_id !== "string" || !referencePattern.test(value.outreach_id) ||
      typeof value.to !== "string" || value.to.length > 254) return false;
  const [local, domain, extra] = value.to.split("@");
  return extra === undefined && local.length <= 64 &&
    /^[a-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z0-9!#$%&'*+\-/=?^_`{|}~]+)*$/i.test(local) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(domain ?? "") &&
    typeof value.subject === "string" && !!value.subject.trim() && !/[\x00-\x1f\x7f]/.test(value.subject) &&
    encoding.encode(value.subject).length <= 512 &&
    typeof value.text === "string" && !!value.text.trim() && encoding.encode(value.text).length <= 32 * 1024 &&
    (value.reply === undefined || (Number.isSafeInteger(value.reply?.uid) && value.reply.uid > 0 &&
      validMessageId(value.reply.messageId) && validContentHash(value.reply.contentHash)));
}

export function createMailClient(env, request = fetch, sleep = (ms) => new Promise((done) => setTimeout(done, ms))) {
  const id = env.HOSTINGER_MAILBOX_RESOURCE_ID;
  const secret = env.HOSTINGER_AGENTIC_MAIL_API_TOKEN;
  if (typeof id !== "string" || !resourcePattern.test(id) || typeof secret !== "string" || !secret ||
      /[\s\x00-\x1f\x7f]/.test(secret)) return null;
  const base = "/api/v1/mailboxes/" + encodeURIComponent(id);
  const requestApi = (path, method = "GET", payload) => request(origin + path, {
    method, redirect: "manual", signal: AbortSignal.timeout(4500),
    headers: { authorization: "Bearer " + secret, "content-type": "application/json", accept: "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const read = async (path, method, payload) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      let result;
      try {
        result = await requestApi(path, method, payload);
        if (result.status === 200) return (await readBoundedJson(result.body, 1024 * 1024)).parse();
        if (result.status !== 429 && result.status < 500) {
          await result.body?.cancel();
          break;
        }
      } catch {
        // Read requests can be retried within the same attempt and delay budget.
      }
      const retry = result?.headers.get("retry-after");
      const backoff = 200 * (2 ** attempt);
      const delay = retry ? (/^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()) : backoff;
      if (result?.body && !result.bodyUsed) await result.body.cancel();
      if (attempt === 2 || delay > 900) break;
      // Do not retry before the provider's requested time.
      await sleep(Number.isFinite(delay) ? Math.max(backoff, delay) : backoff);
    }
    throw new Error("mail_read_unavailable");
  };
  const folder = (name) => base + "/folders/" + encodeURIComponent(name) + "/messages";
  return {
    async verifyMailbox() {
      const result = await read("/api/v1/me");
      const mailboxes = result?.data?.mailboxes;
      if (!Array.isArray(mailboxes) || mailboxes.length !== 1 ||
          mailboxes[0].resourceId !== id || mailboxes[0].address?.toLowerCase() !== commercialSender) {
        throw new Error("mailbox_scope_unverified");
      }
    },
    async inbox(page, since) {
      return read(folder("INBOX") + "/search?page=" + page + "&perPage=50&sort=uid", "POST", { since });
    },
    async inboxMessage(uid) {
      return (await read(folder("INBOX") + "/" + uid)).data;
    },
    async inboxText(uid) {
      return (await read(folder("INBOX") + "/" + uid + "/text")).data;
    },
    async sentSearch(filter) {
      return read(folder("INBOX.Sent") + "/search?page=1&perPage=20&sort=-uid", "POST", filter);
    },
    latestSent() {
      return read(folder("INBOX.Sent") + "?page=1&perPage=1&sort=-date");
    },
    async sentText(uid) {
      return (await read(folder("INBOX.Sent") + "/" + uid + "/text")).data;
    },
    send: (payload) => requestApi(base + "/send", "POST", payload),
  };
}

const marker = (reference) => "Reference: " + reference;
const sentBody = (text, reference) => text.trimEnd() + "\n\n" + marker(reference);

export function classifyDispatchResult(result, reference) {
  if (result?.reference === reference) {
    if (result.status === "accepted") return { state: "accepted" };
    if ((result.status === "temporary_rejection" && ["preflight_unavailable", "rolling_hour"].includes(result.reason)) ||
        (result.status === "permanent_rejection" &&
          ["provider_rejected_request", "inbox_identity_changed"].includes(result.reason))) {
      return { state: "failed", errorDetail: result.status + ":" + result.reason };
    }
  }
  return { state: "ambiguous" };
}

export async function readInboundThread(client, uid, recipient, expectedId) {
  const validate = (message) => message?.uid === uid && message.path === "INBOX" &&
    message.from?.address?.toLowerCase() === recipient && recipient !== commercialSender &&
    validMessageId(message.messageId) && (!expectedId || message.messageId === expectedId) &&
    (message.to?.some(({ address }) => address?.toLowerCase() === commercialSender) ?? false) &&
    Array.isArray(message.flags);
  const before = await client.inboxMessage(uid);
  if (!validate(before)) return null;
  const body = await client.inboxText(uid);
  const after = await client.inboxMessage(uid);
  if (!validate(after) || after.messageId !== before.messageId || after.subject !== before.subject ||
      typeof body?.text !== "string" || !body.text.trim() || encoding.encode(body.text).length > 24 * 1024 ||
      body.truncated === true || typeof after.subject !== "string" || encoding.encode(after.subject).length > 512) return null;
  return {
    messageId: after.messageId, subject: after.subject, text: body.text,
    answered: after.flags.some((flag) => typeof flag === "string" && flag.toLowerCase() === "\\answered"),
    contentHash: await sha256(JSON.stringify([after.messageId, recipient, after.subject, body.text])),
  };
}

// Use the mailbox-wide listing, independently of recipient, thread and ledger.
export async function mailboxWindowOpen(client, clock = Date.now) {
  const { data, pagination } = await client.latestSent();
  if (!Array.isArray(data) || pagination?.page !== 1 || pagination.perPage !== 1 ||
      !Number.isSafeInteger(pagination.total) || pagination.total < 0 ||
      data.length !== Math.min(1, pagination.total) ||
      (pagination.total ? pagination.totalPages !== pagination.total : ![0, 1].includes(pagination.totalPages))) {
    throw new Error("sent_window_unverified");
  }
  if (!data.length) return true;
  const [last] = data;
  if (last?.path !== "INBOX.Sent" || !Number.isSafeInteger(last.uid) || last.uid < 1 ||
      typeof last.date !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(last.date) ||
      !Number.isFinite(Date.parse(last.date))) throw new Error("sent_window_unverified");
  return clock() - Date.parse(last.date) >= CAMPAIGN.minIntervalMinutes * 60000;
}

export async function hostingerDispatch(client, message) {
  const reference = message.outreach_id;
  const written = reference.startsWith(WRITTEN_REVIEW_PREFIX);
  if (written && !message.reply) return { status: 'permanent_rejection', reference, reason: 'inbox_identity_changed' };
  try {
    await client.verifyMailbox();
    if (message.reply) {
      const original = await readInboundThread(client, message.reply.uid, message.to, message.reply.messageId);
      if (!original || original.contentHash !== message.reply.contentHash) {
        return { status: "permanent_rejection", reference, reason: "inbox_identity_changed" };
      }
      if (original.answered) return { status: "ambiguous", reference, reason: "existing_thread_reply" };
      const sent = await client.sentSearch({ header: "In-Reply-To:" + original.messageId });
      if (!Array.isArray(sent.data) || sent.data.length || sent.pagination?.total !== 0) {
        return { status: "ambiguous", reference, reason: "existing_thread_reply" };
      }
    }
    if (!await mailboxWindowOpen(client)) return { status: "temporary_rejection", reference, reason: "rolling_hour" };
  } catch {
    return { status: "temporary_rejection", reference, reason: "preflight_unavailable" };
  }
  try {
    const response = await client.send({
      to: [message.to], displayName: "Muffin Data", subject: message.subject,
      text: written ? message.text : sentBody(message.text, reference),
      ...(message.reply ? { inReplyTo: { uid: message.reply.uid, folder: "INBOX" } } : {}),
    });
    if (response.status === 204) return { status: "accepted", reference };
    await response.body?.cancel();
    // These responses reject the request. Retry policy remains an operator decision.
    if ([401, 403, 422].includes(response.status)) {
      return { status: "permanent_rejection", reference, reason: "provider_rejected_request" };
    }
  } catch {
    // A transport timeout or late error can follow provider acceptance.
  }
  return { status: "ambiguous", reference, reason: "provider_acceptance_unknown" };
}

export async function findSentReceipt(client, reference, recipient, thread,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  if (typeof reference !== "string" || !referencePattern.test(reference) || typeof recipient !== "string") {
    throw new Error("invalid_reconciliation_request");
  }
  const written = reference.startsWith(WRITTEN_REVIEW_PREFIX);
  const controlled = /^reply_[a-z0-9]{16,48}$/.test(reference);
  if ((written || controlled) && !validMessageId(thread?.messageId)) return null;
  await client.verifyMailbox();
  const filter = written ? { header: 'In-Reply-To:' + thread.messageId } : { body: marker(reference) };
  let sent = await client.sentSearch(filter);
  if (written) {
    // Provider acceptance can precede visibility in the Sent search index.
    for (const delay of [500, 1500]) {
      if (sent?.pagination?.total !== 0 || !Array.isArray(sent.data) || sent.data.length !== 0) break;
      await sleep(delay);
      sent = await client.sentSearch(filter);
    }
  }
  if (!Array.isArray(sent?.data) || sent.pagination?.total !== 1 || sent.data.length !== 1) return null;
  const row = sent.data[0];
  if (row.path !== "INBOX.Sent" || !Number.isSafeInteger(row.uid) || row.uid < 1 || !validMessageId(row.messageId) ||
      row.from?.address?.toLowerCase() !== commercialSender || row.to?.length !== 1 ||
      row.to[0].address?.toLowerCase() !== recipient || (row.cc?.length ?? 0) || (row.bcc?.length ?? 0)) return null;
  if (thread && (row.inReplyTo !== thread.messageId || row.subject !== thread.subject)) return null;
  const text = (await client.sentText(row.uid))?.text;
  if (typeof text !== "string" || (!written && text.trimEnd().split(/\r?\n/).at(-1) !== marker(reference))) return null;
  if (thread && text.replace(/\r\n/g, "\n").trimEnd() !==
      (written ? thread.text.trimEnd() : sentBody(thread.text, reference)).replace(/\r\n/g, "\n")) return null;
  if (controlled) {
    // A manual reply may have no marker. Require both searches to identify one and the same copy.
    const replies = await client.sentSearch({ header: 'In-Reply-To:' + thread.messageId });
    if (!Array.isArray(replies?.data) || replies.pagination?.total !== 1 || replies.data.length !== 1) return null;
    const copy = replies.data[0];
    if (copy?.path !== row.path || copy.uid !== row.uid || copy.messageId !== row.messageId ||
        copy.inReplyTo !== thread.messageId) return null;
  }
  return sha256(row.messageId);
}
