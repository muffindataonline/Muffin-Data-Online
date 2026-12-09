import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSmtp } from "./fake-smtp.js";
import { sendSmtp, validSmtpMessage } from "../worker/smtp.js";

const message = { outreach_id: "out_synthetic001", to: "recipient@example.test",
  subject: "Synthetic — " + "é".repeat(42), text: "Synthetic text\n.\nA second line." };
const password = "synthetic-password";

test("SMTP uses the fixed implicit TLS endpoint and compliant MIME and envelope", async () => {
  const mock = fakeSmtp();
  const response = await sendSmtp((address, options) => {
    assert.deepEqual(address, { hostname: "smtp.hostinger.com", port: 465 });
    assert.deepEqual(options, { secureTransport: "on" });
    return mock.socket;
  }, message, password);
  assert.deepEqual(response, { status: "accepted", reference: message.outreach_id });
  assert.equal(mock.sent[0], "EHLO muffindata.online\r\n");
  assert.equal(mock.sent[1], "AUTH PLAIN " + Buffer.from("\0hello@muffindata.online\0" + password).toString("base64") + "\r\n");
  assert.equal(mock.sent[2], "MAIL FROM:<hello@muffindata.online>\r\n");
  assert.equal(mock.sent[3], "RCPT TO:<recipient@example.test>\r\n");
  assert.equal(mock.sent[4], "DATA\r\n");
  const mime = mock.sent[5];
  assert.match(mime, /Message-ID: <out_synthetic001@muffindata\.online>/);
  assert.match(mime, /(?:\r\n) =\?UTF-8\?B\?/);
  const body = mime.split("\r\n\r\n")[1];
  assert.equal(Buffer.from(body.replace(/\r\n\.\r\n$/, ""), "base64").toString(), "Synthetic text\r\n.\r\nA second line.");
  assert.equal(mock.sent[6], "QUIT\r\n");
  assert.equal(mock.sent.length, 7);
});

test("LOGIN is supported over TLS with the fixed authenticated sender", async () => {
  const mock = fakeSmtp({ replies: [
    "250 AUTH LOGIN\r\n", "334 Username\r\n", "334 Password\r\n", "235 OK\r\n",
    "250 OK\r\n", "251 OK\r\n", "354 Continue\r\n", "250 Accepted\r\n", "221 Goodbye\r\n",
  ] });
  const result = await sendSmtp(() => mock.socket, message, password);
  assert.equal(result.status, "accepted");
  assert.equal(mock.sent[1], "AUTH LOGIN\r\n");
});

for (const [finalReply, expected] of [
  ["451 Deferred\r\n", "temporary_rejection"], ["554 Refused\r\n", "permanent_rejection"],
  [null, "ambiguous"], [undefined, "ambiguous"],
]) {
  test("DATA outcome is " + expected + " for " + String(finalReply).trim(), async () => {
    const mock = fakeSmtp({ replies: [
      "250 AUTH PLAIN\r\n", "235 OK\r\n", "250 OK\r\n", "250 OK\r\n", "354 Continue\r\n", finalReply,
    ] });
    let attempts = 0;
    const outcome = await sendSmtp(() => { attempts++; return mock.socket; }, message, password, { timeoutMs: 60 });
    assert.equal(outcome.status, expected);
    assert.equal(outcome.reference, message.outreach_id);
    assert.equal(attempts, 1);
    assert.equal(mock.sent.length, 6);
    if (finalReply) {
      assert.equal(outcome.stage, "acceptance");
      assert.equal(outcome.smtp_code, Number(finalReply.slice(0, 3)));
    }
  });
}

test("rejects envelope and header manipulation and invalid sizes", () => {
  assert.equal(validSmtpMessage(message), true);
  for (const to of ["a@example.test,b@example.test", "a@example.test>\r\n", "a@example.test\u0000", "a@@example.test"]) {
    assert.equal(validSmtpMessage({ ...message, to }), false);
  }
  assert.equal(validSmtpMessage({ ...message, subject: "Synthetic\r\nCc: extra@example.test" }), false);
  assert.equal(validSmtpMessage({ ...message, outreach_id: "a@b.test" }), false);
  assert.equal(validSmtpMessage({ ...message, text: "€".repeat(12000) }), false);
});

test("TLS failure and pending connections never reach SMTP AUTH", async () => {
  for (const opened of [Promise.resolve().then(() => { throw new Error("certificate rejected"); }), new Promise(() => {})]) {
    const mock = fakeSmtp({ opened });
    assert.equal((await sendSmtp(() => mock.socket, message, password, { timeoutMs: 30 })).status, "temporary_rejection");
    assert.deepEqual(mock.sent, []);
  }
});
