import { controlledDraft } from "./meeting-template.js";
import { checkInboxCrmLink, requestTransport } from './hostinger-intake.js';
import { appendAudit } from './outreach-governance.js';
import { reserveThreadReply, dispatchThreadReply, consumeReply } from './hostinger-replies.js';

export function target(env) {
  const id = env.PRIVATE_REPLY_ID;
  return env.APP_ENV === 'production' && !env.WRITTEN_REPLY_ONCE_TARGET && !env.PRIVATE_DISPATCH_TEST_RECIPIENT && env.PRIVATE_DISPATCH_ENABLED === 'true' &&
    env.PRIVATE_DISPATCH_MODE === 'controlled_reply' && env.OUTREACH_GOVERNANCE_ENABLED === 'true' &&
    env.OUTREACH_SENDING_ENABLED === 'true' && env.HOSTINGER_INBOUND_ENABLED === 'true' &&
    env.OUTREACH_TRANSPORT?.fetch && env.OUTREACH_TRANSPORT_KEY && env.DB &&
    typeof id === 'string' && /^reply_[a-z0-9]{16,48}$/.test(id) ? id : null;
}

export async function runReply(env, clock) {
  const id = target(env);
  if (!id) return 'disabled';
  const row = await env.DB.prepare("SELECT subject, body, message_digest, consent_ref, lawful_basis_ref FROM hostinger_thread_replies WHERE reply_id=?1 AND state='approved' AND inbox_uid<>54").bind(id).first();
  let open;
  try { open = (await requestTransport(env, '/send-window', {})).open; }
  catch { return 'held'; }
  if (!row || !controlledDraft(row.subject, row.body, clock()) || row.consent_ref === row.lawful_basis_ref ||
      open !== true ||
      await checkInboxCrmLink(env.DB, env, row.message_digest) !== 'link_verified' ||
      !await reserveThreadReply(env.DB, id, clock())) return 'held';
  const result = await dispatchThreadReply(env.DB, env, id, clock());
  await appendAudit(env.DB, { actor: 'private-dispatch', action: 'hostinger.reply.dispatch',
    subject_type: 'reply', subject_id: id, outcome: 'info', detail: { state: result?.state ?? 'held' } });
  return result?.state ?? 'held';
}

export async function authorizePost(env, key, message, clock) {
  const id = target(env);
  if (!id || message?.outreach_id !== id || typeof key !== 'string' || key.length < 32 ||
      key !== env.OUTREACH_TRANSPORT_KEY) return false;
  return consumeReply(env.DB, message, clock());
}
