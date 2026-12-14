import { validCommercialMessage } from './hostinger-mail.js';
import { dispatchThreadReply, internalReplyTarget, reserveThreadReply, validMeetingDraft } from './hostinger-replies.js';
import { checkInboxCrmLink, requestTransport } from './hostinger-intake.js';
import { writtenReplyOnce, WRITTEN_REVIEW_PREFIX } from './written-reply-once.js';
import { sha256 } from './mail-http.js';
import { appendAudit, campaignPhase, EMAIL_DESK_WORKFLOW, reserveSend } from './outreach-governance.js';

const draftColumns = `json_array(business_email_norm, email_draft_subject, email_draft_body,
  draft_verified_at, founder_authorized_at)`;
const idPattern = /^[a-z0-9_.:-]{1,128}$/i;
const secretPattern = /^[0-9a-f]{64}$/;

export function authorized(key, expected) {
  if (typeof key !== 'string' || typeof expected !== 'string' ||
      !secretPattern.test(key) || !secretPattern.test(expected)) return false;
  let mismatch = 0;
  for (let index = 0; index < key.length; index++) mismatch |= key.charCodeAt(index) ^ expected.charCodeAt(index);
  return mismatch === 0;
}

export async function approveProspectDraft(db, { prospect_id, recipient, subject, text }, now) {
  if (typeof prospect_id !== 'string' || !idPattern.test(prospect_id) ||
      !validMeetingDraft(subject, text) || !campaignPhase(now).coldOutreachAllowed) return null;
  const row = await db.prepare(`SELECT ${draftColumns} AS draft, business_email_norm AS recipient
    FROM prospect_queue WHERE prospect_id = ?1 AND email_draft_subject = ?2 AND email_draft_body = ?3`)
    .bind(prospect_id, subject, text).first();
  if (!row || row.recipient !== recipient ||
      !validCommercialMessage({ outreach_id: 'out_approval', to: recipient, subject, text })) return null;
  return db.prepare(`INSERT INTO outreach_dispatch_approvals (prospect_id, content_sha256, approved_at)
    SELECT prospect_id, ?2, ?3 FROM prospect_queue WHERE prospect_id = ?1 AND ${draftColumns} = ?4
      AND qualification_status = 'ELIGIBLE' AND operational_readiness_status = 'ready'
      AND founder_authorization_status = 'authorized' AND julianday(founder_authorized_at) <= julianday(?3)
      AND julianday(draft_verified_at) <= julianday(?3)
    ON CONFLICT DO NOTHING RETURNING prospect_id`)
    .bind(prospect_id, await sha256(row.draft), now, row.draft).first();
}

async function mailboxAllowsReservation(env) {
  try {
    return (await requestTransport(env, '/send-window', {})).open === true;
  } catch {
    return false;
  }
}

export async function runApprovedDispatch(env, key, dispatchOutreach, clock = () => new Date().toISOString()) {
  if (!authorized(key, env.PRIVATE_DISPATCH_KEY)) return 'unauthorized';
  if (env.APP_ENV !== 'production' || env.OUTREACH_GOVERNANCE_ENABLED !== 'true' ||
      env.HOSTINGER_INBOUND_ENABLED !== 'true' || !env.OUTREACH_TRANSPORT_KEY || !env.OUTREACH_TRANSPORT?.fetch ||
      !env.DB) return 'disabled';
  const db = env.DB;
  const now = clock();
  if (env.WRITTEN_REPLY_ONCE_TARGET) {
    const written = writtenReplyOnce(env.WRITTEN_REPLY_ONCE_TARGET, now);
    if (!written || env.PRIVATE_DISPATCH_MODE !== 'disabled' || env.PRIVATE_DISPATCH_ENABLED !== 'false' ||
        env.OUTREACH_SENDING_ENABLED !== 'false') return 'disabled';
    if (!campaignPhase(now).inboundReplyAllowed) return 'closed';
    if (!await mailboxAllowsReservation(env) || await checkInboxCrmLink(db, env, written.digest) !== 'link_verified' ||
        !await reserveThreadReply(db, written.id, now, null, written)) return 'held';
    const claimTime = clock();
    const outcome = writtenReplyOnce(env.WRITTEN_REPLY_ONCE_TARGET, claimTime)
      ? await dispatchThreadReply(db, env, written.id, claimTime, written) : null;
    await appendAudit(db, { actor: 'private-dispatch', action: 'hostinger.reply.dispatch', subject_type: 'reply',
      subject_id: written.id, outcome: 'info', detail: { state: outcome?.state ?? 'held' } });
    return outcome ? 'attempted' : 'held';
  }
  const target = internalReplyTarget(env);
  const sendsEnabled = target ? env.OUTREACH_SENDING_ENABLED === 'false'
    : env.PRIVATE_DISPATCH_MODE === 'commercial' && env.OUTREACH_SENDING_ENABLED === 'true';
  if (env.PRIVATE_DISPATCH_ENABLED !== 'true' || !sendsEnabled) return 'disabled';
  const phase = campaignPhase(now);
  if (!phase.inboundReplyAllowed && !phase.coldOutreachAllowed) return 'closed';

  // Inbound approvals get priority. Unexpired but blocked replies hold cold outreach for operator review.
  if (phase.inboundReplyAllowed) {
    const { results } = await db.prepare(`SELECT r.reply_id FROM hostinger_thread_replies r
      JOIN hostinger_inbox_messages i ON i.message_digest = r.message_digest
      WHERE r.state = 'approved' AND julianday(r.approved_at) BETWEEN julianday(?1, '-1 day') AND julianday(?1)
        AND substr(r.reply_id, 1, ${WRITTEN_REVIEW_PREFIX.length}) <> '${WRITTEN_REVIEW_PREFIX}'
        AND ((?2 IS NULL AND substr(r.reply_id, 1, 11) <> 'reply_test_')
          OR (r.recipient = ?2 AND r.message_digest = ?3 AND substr(r.reply_id, 1, 11) = 'reply_test_'))
      ORDER BY i.received_at, r.inbox_uid LIMIT 10`).bind(now, target?.recipient ?? null, target?.digest ?? null).all();
    for (const reply of results) {
      if (!await mailboxAllowsReservation(env)) return 'held';
      if (!await reserveThreadReply(db, reply.reply_id, now, target)) continue;
      const outcome = await dispatchThreadReply(db, env, reply.reply_id, clock());
      await appendAudit(db, { actor: 'private-dispatch', action: 'hostinger.reply.dispatch', subject_type: 'reply',
        subject_id: reply.reply_id, outcome: 'info', detail: { state: outcome?.state ?? 'held' } });
      return 'attempted';
    }
    if (results.length > 0) return 'held';
  }

  if (target) return 'idle';
  if (!phase.coldOutreachAllowed) return 'closed';
  const { results } = await db.prepare(`SELECT p.prospect_id, ${draftColumns} AS draft, a.content_sha256
    FROM prospect_queue p JOIN outreach_dispatch_approvals a ON p.prospect_id = a.prospect_id
    WHERE p.qualification_status = 'ELIGIBLE' AND p.operational_readiness_status = 'ready'
      AND julianday(a.approved_at) <= julianday(?1)
      AND NOT EXISTS (SELECT 1 FROM outreach_ledger l WHERE l.idempotency_key = 'private:' || p.prospect_id || ':' || a.content_sha256)
    ORDER BY p.priority, a.approved_at DESC, p.prospect_id, a.content_sha256 LIMIT 20`).bind(now).all();
  for (const candidate of results) {
    const [, subject, text] = JSON.parse(candidate.draft);
    if (await sha256(candidate.draft) !== candidate.content_sha256 || !validMeetingDraft(subject, text)) continue;
    if (!await mailboxAllowsReservation(env)) return 'held';
    const reservation = await reserveSend(db, { prospectId: candidate.prospect_id, workflowId: EMAIL_DESK_WORKFLOW,
      idempotencyKey: `private:${candidate.prospect_id}:${candidate.content_sha256}`, now, reviewedDraft: candidate.draft });
    if (!reservation.reserved) continue;
    const outcome = await dispatchOutreach(db, env, reservation.outreach_id, clock, candidate.draft);
    await appendAudit(db, { actor: 'private-dispatch', action: 'outreach.dispatch', subject_type: 'outreach',
      subject_id: reservation.outreach_id, outcome: 'info', detail: { status: outcome.status } });
    return 'attempted';
  }
  return 'idle';
}
