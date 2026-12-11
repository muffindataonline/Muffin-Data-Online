import assert from "node:assert/strict";
import { test } from "node:test";
import { createMailClient, findSentReceipt, hostingerDispatch, mailboxWindowOpen } from "../worker/hostinger-mail.js";
import { createTransport } from "../worker/outreach-transport.js";
import { sha256 } from "../worker/mail-http.js";

const env = {
  HOSTINGER_AGENTIC_MAIL_API_TOKEN: "synthetic-only",
  HOSTINGER_MAILBOX_RESOURCE_ID: "synthetic-mailbox",
  OUTREACH_TRANSPORT_KEY: "synthetic-binding-key",
  OUTREACH_ADAPTER_ENABLED: "true",
  OUTREACH_ADAPTER_ENV: "production",
};
const mailbox = { address: "hello@muffindata.online", resourceId: env.HOSTINGER_MAILBOX_RESOURCE_ID };
const outbound = { outreach_id: "out_synthetic_reference", to: "sender@example.test", subject: "Meeting", text: "Synthetic body" };
const original = { uid: 17, path: "INBOX", flags: [], subject: "Question", from: { address: outbound.to },
  to: [{ address: mailbox.address }], messageId: "<source@example.test>" };
const originalBody = "Synthetic inbound enquiry";
const emptySent = () => Response.json({data: [], pagination: {page: 1, perPage: 1, total: 0, totalPages: 0}});

const clientWith = (handler) => createMailClient(env, async (rawUrl, init) => {
  const url = new URL(rawUrl);
  assert.equal(url.origin, "https://api.mail.hostinger.com");
  assert.equal(init.redirect, "manual");
  assert.equal(init.headers.authorization, "Bearer synthetic-only");
  assert.ok(init.signal instanceof AbortSignal);
  if (url.pathname.endsWith("/INBOX.Sent/messages")) {
    assert.equal(init.method, "GET");
    assert.equal(url.search, "?page=1&perPage=1&sort=-date");
    return emptySent();
  }
  return handler(url, init);
}, async () => {});

const identity = (...mailboxes) => Response.json({ data: { mailboxes } });

test("Mailbox-wide rolling hour uses the exact boundary and rejects uncertain Sent evidence", async () => {
  const now = Date.parse("2026-12-11T12:00:00Z");
  const latest = { path: "INBOX.Sent", uid: 31, date: "" };
  const page = { data: [latest], pagination: { page: 1, perPage: 1, total: 37, totalPages: 37 } };
  const client = { latestSent: async () => page };
  for (const [age, allowed] of [[300000, false], [3599999, false], [3600000, true], [-1000, false]]) {
    latest.date = new Date(now - age).toISOString();
    assert.equal(await mailboxWindowOpen(client, () => now), allowed);
  }
  latest.date = "missing";
  await assert.rejects(mailboxWindowOpen(client), /sent_window_unverified/);
  page.data = [];
  await assert.rejects(mailboxWindowOpen(client), /sent_window_unverified/);
});

test("A manual send appearing after reservation blocks the final provider POST", async () => {
  let attempts = 0;
  const client = {
    verifyMailbox: async () => {},
    latestSent: async () => ({ data: [{uid:11, path:"INBOX.Sent", date:new Date().toISOString()}],
      pagination:{page:1, perPage:1, total:1, totalPages:1} }),
    send: async () => { attempts++; return new Response(null,{status:204}); },
  };
  assert.equal((await hostingerDispatch(client, outbound)).reason,"rolling_hour");
  client.latestSent = async () => { throw Error("provider unavailable"); };
  assert.equal((await hostingerDispatch(client, outbound)).reason,"preflight_unavailable");
  assert.equal(attempts,0);
});

test("Manual-send race: a mailbox append during the provider POST misses the last Sent read", async () => {
  const accepted = [];
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const client = {
    verifyMailbox: async () => {},
    latestSent: async () => ({ data: [], pagination: {page:1, perPage:1, total:0, totalPages:0} }),
    send: async () => {
      started.resolve();
      await release.promise;
      accepted.push("automated");
      return new Response(null, {status:204});
    },
  };
  const attempt = hostingerDispatch(client, outbound);
  await started.promise;
  accepted.push("manual");
  release.resolve();
  assert.equal((await attempt).status, "accepted");
  assert.deepEqual(accepted, ["manual", "automated"]);
});

test('One-time written transport requires all pins and preserves the approved plain-text body', async () => {
  let sends = 0;
  const ref = 'reply_written_synthetic1';
  const message = { ...outbound, outreach_id: ref, reply: {
    uid: original.uid, messageId: original.messageId,
    contentHash: await sha256(JSON.stringify([original.messageId, outbound.to, original.subject, originalBody])),
  } };
  const binding = { id: ref, recipient: message.to, digest: await sha256(original.messageId),
    draftHash: await sha256(JSON.stringify([message.subject, message.text])),
    expiresAt: new Date(Date.now() + 60_000).toISOString() };
  const adapter = createTransport(async (url, request) => {
    const path = new URL(url).pathname;
    if (path === '/api/v1/me') return identity(mailbox);
    if (path.endsWith('/INBOX.Sent/messages')) return emptySent();
    if (path.endsWith('/INBOX/messages/17/text')) return Response.json({ data: { text: originalBody } });
    if (path.endsWith('/INBOX/messages/17')) return Response.json({ data: original });
    if (path.endsWith('/INBOX.Sent/messages/search')) return Response.json({ data: [], pagination: { total: 0 } });
    assert.ok(path.endsWith('/send'));
    assert.equal(JSON.parse(request.body).text, message.text);
    sends++;
    return new Response(null, { status: 204 });
  });
  const send = (input, overrides = {}) => adapter.fetch(new Request('https://outreach-transport.internal/send', {
    method: 'POST', headers: { authorization: 'Bearer ' + env.OUTREACH_TRANSPORT_KEY }, body: JSON.stringify(input),
  }), { ...env, OUTREACH_ADAPTER_ENABLED: 'false', WRITTEN_REPLY_ONCE_TARGET: JSON.stringify(binding), ...overrides });
  assert.equal((await send({ ...message, text: message.text + ' Changed.' })).status, 403);
  assert.equal((await send({ ...message, outreach_id: 'reply_written_another1' })).status, 403);
  assert.equal((await send({ ...message, to: 'different@example.test' })).status, 403);
  assert.equal((await send(message, { OUTREACH_ADAPTER_ENV: 'staging' })).status, 404);
  assert.equal((await send(message, { OUTREACH_ADAPTER_ENABLED: 'true', WRITTEN_REPLY_ONCE_TARGET: '' })).status, 403);
  assert.equal(sends, 0);
  assert.equal((await (await send(message)).json()).status, 'accepted');
  assert.equal(sends, 1);
  const sentRow = { uid: 29, path: 'INBOX.Sent', messageId: '<written-sent@example.test>',
    from: { address: 'hello@muffindata.online' }, to: [{ address: message.to }], inReplyTo: original.messageId, subject: message.subject };
  const sentClient = clientWith((url, request) => {
    const path = new URL(url).pathname;
    if (path === '/api/v1/me') return identity(mailbox);
    if (path.endsWith('/INBOX.Sent/messages/search')) {
      assert.deepEqual(JSON.parse(request.body), { header: 'In-Reply-To:' + original.messageId });
      return Response.json({ data: [sentRow], pagination: { total: 1 } });
    }
    assert.ok(path.endsWith('/INBOX.Sent/messages/29/text'));
    return Response.json({ data: { text: message.text } });
  });
  assert.equal(await findSentReceipt(sentClient, ref, message.to, { ...message.reply, subject: message.subject, text: message.text }),
    await sha256(sentRow.messageId));
});

test("internal test transport rejects commercial sends and requires the exact recipient and original thread", async () => {
  let providerSends = 0;
  const adapter = createTransport(async (url, request) => {
    const path = new URL(url).pathname;
    if (path === "/api/v1/me") return identity(mailbox);
    if (path.endsWith('/INBOX.Sent/messages')) return emptySent();
    if (path.endsWith("/INBOX/messages/17/text")) return Response.json({ data: { text: originalBody } });
    if (path.endsWith("/INBOX/messages/17")) return Response.json({ data: original });
    if (path.endsWith("/INBOX.Sent/messages/search")) return Response.json({ data: [], pagination: { total: 0 } });
    assert.ok(path.endsWith("/send"));
    assert.deepEqual(JSON.parse(request.body).to, [outbound.to]);
    providerSends++;
    return new Response(null, { status: 204 });
  });
  const flags = {
    ...env, OUTREACH_ADAPTER_ENABLED: "false", OUTREACH_ADAPTER_TEST_RECIPIENT: outbound.to,
    OUTREACH_ADAPTER_TEST_MESSAGE_DIGEST: await sha256(original.messageId),
  };
  const candidate = {
    ...outbound, outreach_id: "reply_test_synthetic",
    reply: { uid: original.uid, messageId: original.messageId,
      contentHash: await sha256(JSON.stringify([original.messageId, outbound.to, original.subject, originalBody])) },
  };
  const send = (body, settings = flags) => adapter.fetch(new Request("https://outreach-transport.internal/send", {
    method: "POST", headers: { authorization: "Bearer " + env.OUTREACH_TRANSPORT_KEY }, body: JSON.stringify(body),
  }), settings);
  assert.equal((await send(outbound)).status, 403);
  assert.equal((await send({ ...candidate, to: "different@example.test" })).status, 403);
  assert.equal((await send({ ...candidate, reply: { ...candidate.reply, messageId: "<different@example.test>" } })).status, 403);
  assert.equal((await send(candidate, env)).status, 403);
  assert.equal(providerSends, 0);
  assert.equal((await (await send(candidate)).json()).status, "accepted");
  assert.equal(providerSends, 1);
});

test("REST send preflights a single mailbox and will never send if the token exceeds that scope", async () => {
  let attempts = 0;
  const client = clientWith((url) => {
    assert.equal(url.pathname, "/api/v1/me");
    attempts++;
    return identity(mailbox, { ...mailbox, resourceId: "other" });
  });
  assert.equal((await hostingerDispatch(client, outbound)).reason, "preflight_unavailable");
  assert.equal(attempts, 1);
});

for (const [status, outcome] of [
  [204, "accepted"], [401, "permanent_rejection"], [403, "permanent_rejection"],
  [422, "permanent_rejection"], [429, "ambiguous"], [500, "ambiguous"], [503, "ambiguous"],
  [302, "ambiguous"], [null, "ambiguous"],
]) {
  test("Hostinger send classifies " + (status ?? "an interrupted connection") + " without replay", async () => {
    let sends = 0;
    const client = clientWith((url, init) => {
      if (url.pathname === "/api/v1/me") return identity(mailbox);
      assert.equal(url.pathname, "/api/v1/mailboxes/synthetic-mailbox/send");
      assert.equal(init.method, "POST");
      assert.deepEqual(JSON.parse(init.body), {
        to: [outbound.to], displayName: "Muffin Data", subject: outbound.subject,
        text: outbound.text + "\n\nReference: " + outbound.outreach_id,
      });
      sends++;
      if (!status) throw new DOMException("Interrupted", "AbortError");
      return new Response(null, { status });
    });
    assert.equal((await hostingerDispatch(client, outbound)).status, outcome);
    assert.equal(sends, 1);
  });
}

test("Hostinger retries bounded reads on transient responses and honors longer provider backoff", async () => {
  for (const [status, seconds] of [[429, "0"], [503, "0"], [503, "10"]]) {
    let reads = 0;
    let sends = 0;
    const client = clientWith((url) => {
      if (url.pathname === "/api/v1/me") return ++reads === 1
        ? new Response(null, { status, headers: { "retry-after": seconds } }) : identity(mailbox);
      sends++;
      return new Response(null, { status: 204 });
    });
    assert.equal((await hostingerDispatch(client, outbound)).status, seconds === "0" ? "accepted" : "temporary_rejection");
    assert.deepEqual([reads, sends], seconds === "0" ? [2, 1] : [1, 0]);
  }
});

test("Repeated 503 reads back off exponentially and stop without sending", async () => {
  let reads = 0;
  const pauses = [];
  const client = createMailClient(env, async (url) => {
    assert.equal(new URL(url).pathname, "/api/v1/me");
    reads++;
    return new Response(null, { status: 503 });
  }, async (ms) => { pauses.push(ms); });
  assert.equal((await hostingerDispatch(client, outbound)).status, "temporary_rejection");
  assert.equal(reads, 3);
  assert.deepEqual(pauses, [200, 400]);
});

test("A reply uses the trusted Inbox UID only after exact thread and Sent checks", async () => {
  const contentHash = await sha256(JSON.stringify([original.messageId, outbound.to, original.subject, originalBody]));
  for (const mode of ["clear", "exists", "wrong_identity", "changed_content", "answered", "read_retry"]) {
    let sends = 0;
    let contentReads = 0;
    const client = clientWith((url, init) => {
      if (url.pathname === "/api/v1/me") return identity(mailbox);
      if (url.pathname.endsWith("/folders/INBOX/messages/17")) {
        return Response.json({ data: { ...original, messageId: mode === "wrong_identity" ? "<new@example.test>" : original.messageId,
          flags: mode === "answered" ? ["\\Answered"] : [] } });
      }
      if (url.pathname.endsWith("/folders/INBOX/messages/17/text")) {
        if (++contentReads === 1 && mode === "read_retry") return new Response(null, { status: 503 });
        return Response.json({ data: { text: originalBody + (mode === "changed_content" ? " changed" : ""), html: null } });
      }
      if (url.pathname.endsWith("/folders/INBOX.Sent/messages/search")) {
        assert.deepEqual(JSON.parse(init.body), { header: "In-Reply-To:" + original.messageId });
        return Response.json({ data: mode === "exists" ? [{}] : [], pagination: { total: mode === "exists" ? 1 : 0 } });
      }
      sends++;
      assert.deepEqual(JSON.parse(init.body).inReplyTo, { uid: 17, folder: "INBOX" });
      return new Response(null, { status: 204 });
    });
    const result = await hostingerDispatch(client, { ...outbound, reply: { uid: 17, messageId: original.messageId, contentHash } });
    assert.equal(result.status, { clear: "accepted", exists: "ambiguous", wrong_identity: "permanent_rejection",
      changed_content: "permanent_rejection", answered: "ambiguous", read_retry: "accepted" }[mode]);
    assert.equal(sends, ["clear", "read_retry"].includes(mode) ? 1 : 0);
    if (mode === "read_retry") assert.equal(contentReads, 2);
  }
});

test("Thread reconciliation rejects Sent copies with a changed subject, body or In-Reply-To", async () => {
  const thread = { messageId: original.messageId, subject: outbound.subject, text: outbound.text };
  for (const mode of ["exact", "other_subject", "other_thread", "other_body"]) {
    const client = clientWith((url) => {
      if (url.pathname === "/api/v1/me") return identity(mailbox);
      if (url.pathname.endsWith("/search")) return Response.json({
        data: [{ path: "INBOX.Sent", uid: 42, messageId: "<sent@example.test>", from: mailbox, to: [{ address: outbound.to }],
          subject: mode === "other_subject" ? "Unapproved" : thread.subject,
          inReplyTo: mode === "other_thread" ? "<other@example.test>" : thread.messageId }],
        pagination: { total: 1 },
      });
      return Response.json({ data: { text: (mode === "other_body" ? "Unapproved" : thread.text) +
        "\r\n\r\nReference: " + outbound.outreach_id } });
    });
    assert.equal(Boolean(await findSentReceipt(client, outbound.outreach_id, outbound.to, thread)), mode === "exact");
  }
});

test('Written Sent lookup retries an empty index and rejects ambiguous receipts', async () => {
  const reference = 'reply_written_synthetic1';
  const thread = { messageId: original.messageId, subject: outbound.subject, text: 'Approved\nreply' };
  const receipt = { uid: 36, path: 'INBOX.Sent', messageId: '<receipt@example.test>', from: mailbox,
    to: [{ address: outbound.to }], cc: [], bcc: [], inReplyTo: thread.messageId, subject: thread.subject };
  const empty = { data: [], pagination: { total: 0 } };
  const unique = { data: [receipt], pagination: { total: 1 } };
  const duplicate = { data: [receipt, { ...receipt, uid: 37 }], pagination: { total: 2 } };
  for (const [pages, expected] of [[[empty, unique], true], [[empty, empty, empty], false], [[duplicate], false]]) {
    let searches = 0;
    let textReads = 0;
    const waits = [];
    const client = clientWith((url, init) => {
      if (url.pathname === '/api/v1/me') return identity(mailbox);
      if (url.pathname.endsWith('/INBOX.Sent/messages/search')) {
        assert.deepEqual(JSON.parse(init.body), { header: 'In-Reply-To:' + thread.messageId });
        return Response.json(pages[searches++]);
      }
      assert.equal(init.method, 'GET');
      assert.ok(url.pathname.endsWith('/INBOX.Sent/messages/36/text'));
      textReads++;
      return Response.json({ data: { text: 'Approved\r\nreply' } });
    });
    assert.equal(await findSentReceipt(client, reference, outbound.to, thread, async (ms) => { waits.push(ms); }),
      expected ? await sha256(receipt.messageId) : null);
    assert.equal(searches, pages.length);
    assert.deepEqual(waits, [500, 1500].slice(0, pages.length - 1));
    assert.equal(textReads, Number(expected));
  }
});

test("Sent evidence requires a unique mailbox copy, one exact recipient and the exact reference", async () => {
  const marker = "Reference: " + outbound.outreach_id;
  for (const mode of ["exact", "copied", "other_recipient", "wrong_marker"]) {
    const client = clientWith((url, init) => {
      if (url.pathname === "/api/v1/me") return identity(mailbox);
      if (url.pathname.endsWith("/search")) {
        assert.deepEqual(JSON.parse(init.body), { body: marker });
        return Response.json({ data: [{
          path: "INBOX.Sent", uid: 42, messageId: "<sent@example.test>", from: mailbox,
          to: [{ address: mode === "other_recipient" ? "someone@example.test" : outbound.to }], cc: [], bcc: [],
        }], pagination: { total: mode === "copied" ? 2 : 1 } });
      }
      assert.ok(url.pathname.endsWith("/42/text"));
      return Response.json({ data: { text: "Contents\r\n\r\n" + marker + (mode === "wrong_marker" ? "x" : "") } });
    });
    const evidence = await findSentReceipt(client, outbound.outreach_id, outbound.to);
    if (mode === "exact") assert.match(evidence, /^[a-f0-9]{64}$/);
    else assert.equal(evidence, null);
  }
});

test("Only the private binding can reach the adapter and ambiguous thread headers cannot pass", async () => {
  const invoke = (url, authorization, flags, message = outbound) => createTransport(() => {
    assert.fail("Provider access was unexpected");
  }).fetch(new Request(url, { method: "POST", headers: { authorization }, body: JSON.stringify(message) }), flags);
  const url = "https://outreach-transport.internal/send";
  const proof = "Bearer " + env.OUTREACH_TRANSPORT_KEY;
  assert.equal((await invoke("https://www.muffindata.online/send", proof, env)).status, 404);
  assert.equal((await invoke(url, proof, { ...env, OUTREACH_ADAPTER_ENABLED: "false" })).status, 404);
  assert.equal((await invoke(url, "Bearer unauthorized", env)).status, 401);
  assert.equal((await invoke(url, proof, env, { ...outbound, reply: { uid: 17, messageId: "<x>\r\nBcc:" } })).status, 400);
});

test("Read-only adapter can verify an inbound thread and rejects sending before provider access", async () => {
  const requests = [];
  const adapter = createTransport(async (rawUrl, { method }) => {
    const url = new URL(rawUrl);
    requests.push([method, url.pathname]);
    assert.equal(method, "GET");
    if (url.pathname === "/api/v1/me") return identity(mailbox);
    if (url.pathname.endsWith("/folders/INBOX/messages/17")) return Response.json({ data: original });
    assert.ok(url.pathname.endsWith("/folders/INBOX/messages/17/text"));
    return Response.json({ data: { text: originalBody } });
  });
  const flags = { ...env, OUTREACH_ADAPTER_ENABLED: "false", OUTREACH_ADAPTER_READ_ENABLED: "true" };
  const invoke = (path, body, authorization = "Bearer " + env.OUTREACH_TRANSPORT_KEY) => adapter.fetch(
    new Request("https://outreach-transport.internal" + path, {
      method: "POST", headers: { authorization }, body: JSON.stringify(body),
    }), flags);
  assert.equal((await invoke("/send", outbound)).status, 404);
  assert.equal((await invoke("/inbox-content", { uid: 17, to: outbound.to }, "Bearer wrong")).status, 401);
  assert.equal(requests.length, 0);
  const response = await invoke("/inbox-content", { uid: 17, to: outbound.to });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).thread.messageId, original.messageId);
  assert.deepEqual(requests, [
    ["GET", "/api/v1/me"],
    ["GET", "/api/v1/mailboxes/synthetic-mailbox/folders/INBOX/messages/17"],
    ["GET", "/api/v1/mailboxes/synthetic-mailbox/folders/INBOX/messages/17/text"],
    ["GET", "/api/v1/mailboxes/synthetic-mailbox/folders/INBOX/messages/17"],
  ]);
});

test("Nonproduction and unknown adapter environments never call Hostinger even with copied credentials", async () => {
  const adapter = createTransport(() => assert.fail("Hostinger access was unexpected"));
  for (const environment of ["development", "staging", "unknown", undefined]) {
    for (const path of ["/send", "/inbox", "/inbox-content", "/sent-evidence"]) {
      const response = await adapter.fetch(new Request("https://outreach-transport.internal" + path, {
        method: "POST", headers: { authorization: "Bearer " + env.OUTREACH_TRANSPORT_KEY },
        body: JSON.stringify(outbound),
      }), { ...env, OUTREACH_ADAPTER_ENV: environment, OUTREACH_ADAPTER_READ_ENABLED: "true" });
      assert.equal(response.status, 404);
    }
  }
});
