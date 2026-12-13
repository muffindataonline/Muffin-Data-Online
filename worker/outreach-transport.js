import { controlledDraft } from './meeting-template.js';
import { commercialSender, createMailClient, findSentReceipt, hostingerDispatch, mailboxWindowOpen, readInboundThread, validCommercialMessage, validContentHash } from "./hostinger-mail.js";
import { bearerMatches, readBoundedJson, sha256 } from "./mail-http.js";
import { matchesWrittenSend, writtenReplyOnce, WRITTEN_REVIEW_PREFIX } from './written-reply-once.js';

export function createTransport(requestApi = fetch) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const sendingEnabled = env.OUTREACH_ADAPTER_ENABLED === "true";
      const written = env.OUTREACH_ADAPTER_ENABLED === 'false' &&
        writtenReplyOnce(env.WRITTEN_REPLY_ONCE_TARGET, new Date().toISOString());
        const testDigest = env.OUTREACH_ADAPTER_TEST_MESSAGE_DIGEST;
        const testRecipient = env.OUTREACH_ADAPTER_TEST_RECIPIENT;
        const testEnabled = env.OUTREACH_ADAPTER_ENABLED === "false" &&
          typeof testRecipient === "string" && testRecipient !== "" && validContentHash(testDigest);
        const readEnabled = sendingEnabled || testEnabled || written || env.OUTREACH_ADAPTER_READ_ENABLED === "true";
      if (url.origin !== "https://outreach-transport.internal" || request.method !== "POST" ||
          !["/send", "/send-window", "/inbox", "/inbox-content", "/sent-evidence"].includes(url.pathname) ||
          env.OUTREACH_ADAPTER_ENV !== "production" ||
            !(url.pathname === "/send" ? sendingEnabled || testEnabled || written : readEnabled)) return new Response(null, { status: 404 });
      if (!bearerMatches(request, env.OUTREACH_TRANSPORT_KEY)) return new Response(null, { status: 401 });
      const client = createMailClient(env, requestApi);
      if (!client) return new Response(null, { status: 503 });
      const result = (value) => Response.json(value, { headers: { "cache-control": "no-store" } });
      let input;
      try {
        if (url.pathname === "/send-window") {
          await client.verifyMailbox();
          return result({ open: await mailboxWindowOpen(client) });
        }
        input = (await readBoundedJson(request.body)).parse();
        if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error();
      } catch {
        return new Response(null, { status: 400 });
      }

      try {
        if (url.pathname === "/send") {
          if (!validCommercialMessage(input) || input.to !== input.to.toLowerCase()) {
            return new Response(null, { status: 400 });
          }
          const isInternal = input.outreach_id.startsWith("reply_test_");
          const isWritten = input.outreach_id.startsWith(WRITTEN_REVIEW_PREFIX);
          if (env.WRITTEN_REPLY_ONCE_TARGET) {
            if (!written || testEnabled || !input.reply || !await matchesWrittenSend(written, {
              id: input.outreach_id, recipient: input.to, digest: await sha256(input.reply.messageId),
              subject: input.subject, text: input.text,
            })) return new Response(null, { status: 403 });
            return result(await hostingerDispatch(client, input));
          }
          if (isWritten) return new Response(null, { status: 403 });
          if (testEnabled ? !isInternal || input.to !== testRecipient || !input.reply ||
              await sha256(input.reply.messageId) !== testDigest : isInternal) {
            return new Response(null, { status: 403 });
          }
          return result(await hostingerDispatch(client, input));
        }
        if (url.pathname === "/sent-evidence") {
          return result({ proof: await findSentReceipt(client, input.outreach_id, input.to, input.thread) });
        }
        if (url.pathname === "/inbox-content") {
          if (!Number.isSafeInteger(input.uid) || input.uid < 1 ||
              typeof input.to !== "string" || input.to.length > 254) return new Response(null, { status: 400 });
          await client.verifyMailbox();
          return result({ thread: await readInboundThread(client, input.uid, input.to) });
        }
        if (!Number.isSafeInteger(input.page) || input.page < 1 || input.page > 10000 ||
            !/^\d{4}-\d{2}-\d{2}$/.test(input.since ?? "")) return new Response(null, { status: 400 });
        await client.verifyMailbox();
        const inbox = await client.inbox(input.page, input.since);
        if (!Array.isArray(inbox?.data) || inbox.data.length > 50 || inbox.pagination?.page !== input.page ||
            !Number.isSafeInteger(inbox.pagination?.totalPages) || inbox.pagination.totalPages < 0) {
          return new Response(null, { status: 503 });
        }
        return result({
          page: input.page, totalPages: inbox.pagination.totalPages,
          messages: inbox.data.map((row) => ({
            uid: row.uid, folder: row.path, date: row.date, messageId: row.messageId,
            sender: row.from?.address?.toLowerCase(),
            addressedToMailbox: row.to?.some((recipient) => recipient.address?.toLowerCase() === commercialSender),
          })),
        });
      } catch {
        return new Response(null, { status: 503 });
      }
    },
  };
}

// The deployed entrypoint never forwards a send to the legacy Hostinger adapter.
export function exclusiveTransport(requestApi = fetch) {
  const reader = createTransport(requestApi);
  return { async fetch(request, env) {
    const url = new URL(request.url);
    const reject = status => new Response(null, { status });
    if (url.pathname !== '/send') {
      if (!['/send-window','/inbox','/inbox-content','/sent-evidence'].includes(url.pathname)) return reject(404);
      if (url.pathname === '/send-window' && (!env.EXCLUSIVE_OUTBOUND?.submitExclusive ||
          !env.REPLY_AUTHORITY?.authorizeReply || env.OUTREACH_ADAPTER_ENABLED !== 'true')) return reject(404);
      return reader.fetch(request, env);
    }
    if (url.origin !== 'https://outreach-transport.internal' || request.method !== 'POST' ||
        env.OUTREACH_ADAPTER_ENV !== 'production' || env.OUTREACH_ADAPTER_ENABLED !== 'true' ||
        env.WRITTEN_REPLY_ONCE_TARGET || env.OUTREACH_ADAPTER_TEST_RECIPIENT ||
        !env.EXCLUSIVE_OUTBOUND?.submitExclusive || !env.REPLY_AUTHORITY?.authorizeReply) return reject(404);
    if (!bearerMatches(request, env.OUTREACH_TRANSPORT_KEY)) return reject(401);
    try {
      const input = (await readBoundedJson(request.body)).parse();
      if (!validCommercialMessage(input) || !input.reply || input.reply.uid === 54 ||
          !/^reply_[a-z0-9]{16,48}$/.test(input.outreach_id) || input.to !== input.to.toLowerCase() ||
          !controlledDraft(input.subject, input.text, new Date().toISOString())) return reject(400);
      const client = createMailClient(env, requestApi);
      if (!client) return reject(503);
      client.send = async payload => {
        const key = env.OUTREACH_TRANSPORT_KEY;
        if (await env.REPLY_AUTHORITY.authorizeReply(key, input) !== true) throw Error('held');
        // Require an atomic provider-side claim, common to every submission channel.
        const sender = commercialSender;
        const thread = input.reply.messageId;
        const reference = input.outreach_id;
        const digest = await sha256(JSON.stringify([sender, reference, thread, payload]));
        const receipt = await env.EXCLUSIVE_OUTBOUND.submitExclusive({ sender, reference, thread, payload });
        if (receipt?.accepted !== true || receipt.reference !== reference ||
            receipt.digest !== digest) throw Error('held');
        return new Response(null, { status: 204 });
      };
      return Response.json(await hostingerDispatch(client, input), { headers: { 'cache-control': 'no-store' } });
    } catch { return reject(503); }
  }};
}

export default exclusiveTransport();
