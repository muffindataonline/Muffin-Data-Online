import { controlledDraft, requestsStop } from "./meeting-template.js";
import { sameSuppressionMailbox, campaignPhase, CAMPAIGN, newId, normalizeEmail, verifiedCrmAtWrite, verifiedCrmSnapshot } from "./outreach-governance.js";
import { classifyDispatchResult, validCommercialMessage, validContentHash, validMessageId } from "./hostinger-mail.js";
import { checkInboxCrmLink, requestTransport } from "./hostinger-intake.js";
import { sha256 } from "./mail-http.js";
import { matchesWrittenSend, WRITTEN_REVIEW_PREFIX } from './written-reply-once.js';

const LIVE_STATES = "('reserved','sending','accepted','ambiguous','failed','expired')";
const CLEAR_SUPPRESSIONS = `NOT EXISTS (
  SELECT 1 FROM crm_duplicate_review d WHERE d.match_type='domain'
    AND d.match_key=substr(r.recipient, instr(r.recipient, '@') + 1)
    AND d.status IN ('open','confirmed_duplicate','merged_manually')
) AND NOT EXISTS (
  SELECT 1 FROM email_suppressions s WHERE s.status IN ('active','pending_reverification') AND
    ((s.scope = 'email' AND ${sameSuppressionMailbox('s.email_norm', 'r.recipient')}) OR
     (s.scope = 'domain' AND s.domain_norm = substr(r.recipient, instr(r.recipient, '@') + 1)))
)`;
const SOURCE_CURRENT = `r.inbox_uid <> 54 AND NOT EXISTS (
  SELECT 1 FROM hostinger_thread_replies closed WHERE closed.inbox_uid=54 AND (
    ${sameSuppressionMailbox('closed.recipient','r.recipient')} OR closed.source_message_id=r.source_message_id OR closed.message_digest=r.message_digest)
) AND EXISTS (
  SELECT 1 FROM hostinger_inbox_messages i WHERE i.message_digest = r.message_digest
    AND i.inbox_uid = r.inbox_uid AND i.sender_email = r.recipient
    AND julianday(i.received_at) <= julianday(r.approved_at)
)`;
const GENUINE_ENQUIRY = `EXISTS (
  SELECT 1 FROM crm_lead_links c JOIN hostinger_inbox_messages i ON i.message_digest = r.message_digest
  WHERE c.email = r.recipient AND c.inbox_uid = r.inbox_uid AND c.classification = 'genuine'
    AND julianday(c.verified_at) BETWEEN julianday(i.received_at) AND julianday(?1)
)`;
const freshApproval = `julianday(r.approved_at) BETWEEN julianday(?1, '-1 day') AND julianday(?1)`;
const opaque = (value) => typeof value === "string" && /^[a-z0-9_.:-]{8,128}$/i.test(value);
const SIGNATURE = "Best regards,\nKush Soni\nFounder & Managing Director\nMuffin Data\nhttps://muffindata.online";
// Reply IDs are immutable in D1. This scope survives flag changes and cannot enter the commercial queue.
const TEST_REPLY_PREFIX = "reply_test_";
const TEST_REPLY_TEXT = "This is the requested Muffin Data internal gateway test reply.";

async function matchesWrittenReview(env, input) {
  return env.OUTREACH_SENDING_ENABLED === "false" && env.PRIVATE_DISPATCH_ENABLED === "false" &&
    validContentHash(env.WRITTEN_REPLY_REVIEW_MESSAGE_DIGEST) &&
    input.message_digest === env.WRITTEN_REPLY_REVIEW_MESSAGE_DIGEST &&
    validContentHash(env.WRITTEN_REPLY_REVIEW_DRAFT_SHA256) &&
    typeof input.subject === "string" && typeof input.text === "string" &&
    await sha256(JSON.stringify([input.subject, input.text])) === env.WRITTEN_REPLY_REVIEW_DRAFT_SHA256;
}

export function internalReplyTarget(env) {
  const recipient = normalizeEmail(env.PRIVATE_DISPATCH_TEST_RECIPIENT);
  const digest = env.PRIVATE_DISPATCH_TEST_MESSAGE_DIGEST;
  return env.APP_ENV === "production" && env.PRIVATE_DISPATCH_MODE === "internal_test" &&
    env.OUTREACH_SENDING_ENABLED === "false" &&
    recipient && validContentHash(digest) ? { recipient, digest } : null;
}

function replyEligibility(testTarget, recipientParam, digestParam) {
  return testTarget
    ? `r.recipient = ${recipientParam} AND r.message_digest = ${digestParam}`
    : GENUINE_ENQUIRY;
}

export function validMeetingDraft(subject, text) {
  if (typeof subject !== "string" || typeof text !== "string") return false;
  const normalized = text.replace(/\r\n/g, "\n").trimEnd();
  if (!normalized.endsWith("\n\n" + SIGNATURE)) return false;
  const body = normalized.slice(0, -SIGNATURE.length);
  const content = subject + "\n" + body;
  return /\b(?:founder[ -]led (?:meeting|call)|founder (?:meeting|call)|meeting with kush|introductory (?:call|meeting) with (?:kush|(?:our |the )?founder))\b/i.test(content) &&
    /\bpreferred\b/i.test(body) && /\bdate\b/i.test(body) && /\btime\b/i.test(body) && /\btime ?zone\b/i.test(body) &&
    /\b(?:reply\b[^.\n]{0,70}\b(?:stop|opt[ -]?out|unsubscribe|do not (?:contact|email))|(?:opt[ -]?out|unsubscribe)\b[^.\n]{0,70}\breply)\b/i.test(body) &&
    !/\b(?:buyers?|suppliers?|counterpart(?:y|ies)|datasets?|prices?|pricing|offers?|negotiat(?:e|ion)|introduce|introduction|calendar invitations?|commitments?)\b/i.test(content);
}

async function hasReviewedReply(db, id, state, testTarget, writtenTarget) {
  if (id.startsWith(WRITTEN_REVIEW_PREFIX) !== !!writtenTarget) return false;
  if (id.startsWith(TEST_REPLY_PREFIX) !== !!testTarget) return false;
  const draft = await db.prepare("SELECT subject, body, recipient, message_digest FROM hostinger_thread_replies WHERE reply_id = ?1 AND state = ?2")
    .bind(id, state).first();
  if (writtenTarget) return !!draft && matchesWrittenSend(writtenTarget, {
    id, recipient: draft.recipient, digest: draft.message_digest, subject: draft.subject, text: draft.body,
  });
  return !!draft && (testTarget ? draft.body === TEST_REPLY_TEXT : validMeetingDraft(draft.subject, draft.body));
}

export async function retrieveReplyThread(db, env, messageDigest) {
  if (!validContentHash(messageDigest)) return null;
  const row = await db.prepare(`SELECT inbox_uid, sender_email FROM hostinger_inbox_messages
    WHERE message_digest = ?1`).bind(messageDigest).first();
  if (!row || normalizeEmail(row.sender_email) !== row.sender_email) return null;
  const { thread } = await requestTransport(env, "/inbox-content", { uid: row.inbox_uid, to: row.sender_email });
  if (!validMessageId(thread?.messageId) || await sha256(thread.messageId) !== messageDigest ||
      typeof thread.subject !== "string" || typeof thread.text !== "string" ||
      !validContentHash(thread.contentHash) || typeof thread.answered !== "boolean") return null;
  return { ...thread, uid: row.inbox_uid, recipient: row.sender_email };
}

export async function approveThreadReply(db, env, input, now) {
  const testing = input.purpose === "internal_test";
  const written = input.purpose === "written_review";
  const target = testing ? internalReplyTarget(env) : null;
  if (!validContentHash(input.source_content_hash) || !opaque(input.consent_ref) || !opaque(input.lawful_basis_ref) ||
      !campaignPhase(now).inboundReplyAllowed) return null;
  if (testing) {
    if (!target || input.message_digest !== target.digest) return null;
  } else if (written) {
    if (!await matchesWrittenReview(env, input)) return null;
  } else if (input.purpose !== undefined || !validMeetingDraft(input.subject, input.text)) return null;
  const original = await retrieveReplyThread(db, env, input.message_digest);
  if (!original || original.uid === 54 || requestsStop(original.text) || original.answered || original.contentHash !== input.source_content_hash) return null;
  const crm = testing ? null : await verifiedCrmSnapshot(db, now);
  if (testing ? original.recipient !== target.recipient
    : !crm || await checkInboxCrmLink(db, env, input.message_digest) !== "link_verified") return null;
  const id = newId(testing ? "reply_test" : written ? "reply_written" : "reply");
  const subject = testing ? "Re: " + original.subject.replace(/^Re:\s*/i, "") : input.subject;
  const text = testing ? TEST_REPLY_TEXT : input.text;
  if (!validCommercialMessage({ outreach_id: id, to: original.recipient, subject, text })) return null;

  return db.prepare(`INSERT INTO hostinger_thread_replies
    (reply_id, message_digest, inbox_uid, source_message_id, source_content_hash, recipient,
      subject, body, consent_ref, lawful_basis_ref, approved_at, state, updated_at)
    SELECT ?2, r.message_digest, r.inbox_uid, ?3, ?4, r.recipient, ?5, ?6, ?7, ?8, ?1, 'approved', ?1
    FROM (SELECT message_digest, inbox_uid, sender_email AS recipient, received_at
      FROM hostinger_inbox_messages WHERE message_digest = ?9 AND inbox_uid = ?10 AND sender_email = ?11) r
    WHERE r.inbox_uid<>54 AND NOT EXISTS (SELECT 1 FROM hostinger_thread_replies closed WHERE closed.inbox_uid=54 AND (${sameSuppressionMailbox('closed.recipient','r.recipient')} OR closed.source_message_id=?3 OR closed.message_digest=r.message_digest))
      AND julianday(r.received_at) <= julianday(?1) AND ${CLEAR_SUPPRESSIONS} AND ${replyEligibility(target, "?11", "?9")}
      ${testing ? "" : verifiedCrmAtWrite("?12", "?13")}
    ON CONFLICT DO NOTHING RETURNING reply_id, state`)
    .bind(now, id, original.messageId, original.contentHash, subject, text, input.consent_ref,
      input.lawful_basis_ref, input.message_digest, original.uid, original.recipient,
      ...(testing ? [] : [crm.snapshot, crm.hash])).first();
}

export async function reserveThreadReply(db, id, now, target = null, writtenTarget = null) {
  if (!opaque(id) || !campaignPhase(now).inboundReplyAllowed || !await hasReviewedReply(db, id, "approved", target, writtenTarget)) return null;
  const crm = target ? null : await verifiedCrmSnapshot(db, now);
  if (!target && !crm) return null;
  const cutoff = new Date(Date.parse(now) - CAMPAIGN.minIntervalMinutes * 60000).toISOString();
  const expires = new Date(Date.parse(now) + CAMPAIGN.reservationTtlMinutes * 60000).toISOString();
  return db.prepare(`UPDATE hostinger_thread_replies AS r SET state = 'reserved', updated_at = ?1, expires_at = ?2
    WHERE reply_id = ?3 AND state = 'approved' AND ${freshApproval} AND ${CLEAR_SUPPRESSIONS} AND ${SOURCE_CURRENT}
      AND ${replyEligibility(target, "?5", "?6")} ${target ? "" : verifiedCrmAtWrite("?5", "?6")}
      AND EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id = 1 AND (last_send_at IS NULL OR last_send_at <= ?4))
      AND NOT EXISTS (SELECT 1 FROM outreach_ledger WHERE state NOT IN ('reconciled_sent','reconciled_not_sent'))
      AND NOT EXISTS (SELECT 1 FROM hostinger_thread_replies WHERE state IN ${LIVE_STATES})
    RETURNING reply_id, state, expires_at`).bind(now, expires, id, cutoff,
      ...(target ? [target.recipient, target.digest] : [crm.snapshot, crm.hash])).first();
}

export async function dispatchThreadReply(db, env, id, now, writtenTarget = null) {
  const target = internalReplyTarget(env);
  if (!opaque(id) || !campaignPhase(now).inboundReplyAllowed || !await hasReviewedReply(db, id, "reserved", target, writtenTarget)) return null;
  const crm = target ? null : await verifiedCrmSnapshot(db, now);
  if (!target && !crm) return null;
  const claim = await db.prepare(`UPDATE hostinger_thread_replies AS r SET state = 'sending', updated_at = ?1
    WHERE reply_id = ?2 AND state = 'reserved' AND updated_at <= ?1 AND expires_at > ?1
      AND ${freshApproval} AND ${CLEAR_SUPPRESSIONS} AND ${SOURCE_CURRENT}
      AND ${replyEligibility(target, "?3", "?4")} ${target ? "" : verifiedCrmAtWrite("?3", "?4")}
      AND EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id = 1 AND last_outreach_id = ?2)
    RETURNING recipient, subject, body, inbox_uid, source_message_id, source_content_hash`)
    .bind(now, id, ...(target ? [target.recipient, target.digest] : [crm.snapshot, crm.hash])).first();
  if (!claim) return null;
  const message = {
    outreach_id: id, to: claim.recipient, subject: claim.subject, text: claim.body,
    reply: { uid: claim.inbox_uid, messageId: claim.source_message_id, contentHash: claim.source_content_hash },
  };
  let state = "ambiguous";
  let proof = "response_unknown";
  try {
    if (validCommercialMessage(message)) {
      const outcome = classifyDispatchResult(await requestTransport(env, "/send", message), id);
      state = outcome.state;
      proof = outcome.errorDetail ?? (state === "accepted" ? "provider_accepted" : proof);
    }
  } catch {
    // A lost response is never safe to send again.
  }
  return db.prepare(`UPDATE hostinger_thread_replies SET state = ?1, proof = ?2,
      updated_at = max(updated_at, ?3)
    WHERE reply_id = ?4 AND state = 'sending' RETURNING reply_id, state`)
    .bind(state, proof, now, id).first();
}

export async function reconcileThreadReply(db, env, { reply_id, outcome, evidence_ref }, now) {
  if (!opaque(reply_id)) return null;
  if (outcome === "not_sent" && opaque(evidence_ref)) {
    return db.prepare(`UPDATE hostinger_thread_replies SET state = 'reconciled_not_sent', proof = ?1, updated_at = ?2
      WHERE reply_id = ?3 AND updated_at <= ?2
        AND (state IN ('failed','expired') OR (state = 'reserved' AND expires_at <= ?2))
      RETURNING reply_id, state`).bind(evidence_ref, now, reply_id).first();
  }
  if (outcome !== "sent") return null;
  const row = await db.prepare(`SELECT recipient, subject, body, source_message_id, state, proof
    FROM hostinger_thread_replies WHERE reply_id = ?1 AND state IN ('sending','accepted','ambiguous','reconciled_sent')`)
    .bind(reply_id).first();
  if (!row) return null;
  const { proof } = await requestTransport(env, "/sent-evidence", {
    outreach_id: reply_id, to: row.recipient,
    thread: { messageId: row.source_message_id, subject: row.subject, text: row.body },
  });
  if (!validContentHash(proof)) return null;
  const alreadyReconciled = { reply_id, state: 'reconciled_sent', already_reconciled: true };
  if (row.state === 'reconciled_sent') return row.proof === proof ? alreadyReconciled : null;
  const updated = await db.prepare(`UPDATE hostinger_thread_replies SET state = 'reconciled_sent', proof = ?1, updated_at = ?2
    WHERE reply_id = ?3 AND updated_at <= ?2 AND state IN ('sending','accepted','ambiguous')
    RETURNING reply_id, state`).bind(proof, now, reply_id).first();
  if (updated) return updated;
  // Another operator may have committed the same proof while the Sent lookup was in progress.
  const matched = await db.prepare(`SELECT 1 FROM hostinger_thread_replies
    WHERE reply_id = ?1 AND state = 'reconciled_sent' AND proof = ?2`).bind(reply_id, proof).first();
  return matched ? alreadyReconciled : null;
}
// The adapter calls back after its last Sent read. Only one matching claim can consume the proof.
export async function consumeReply(db, message, now) {
  if (!validCommercialMessage(message) || !message.reply || message.reply.uid === 54 ||
      !controlledDraft(message.subject, message.text, now) || !campaignPhase(now).inboundReplyAllowed) return false;
  const crm = await verifiedCrmSnapshot(db, now);
  if (!crm) return false;
  const result = await db.prepare(`UPDATE hostinger_thread_replies AS r SET proof='post_claimed', updated_at=?1
    WHERE reply_id=?2 AND state='sending' AND proof IS NULL AND updated_at<=?1 AND expires_at>?1
      AND recipient=?3 COLLATE BINARY AND subject=?4 AND body=?5 AND inbox_uid=?6
      AND source_message_id=?7 AND source_content_hash=?8 AND message_digest=?9
      AND ${freshApproval} AND ${CLEAR_SUPPRESSIONS} AND ${SOURCE_CURRENT} AND ${GENUINE_ENQUIRY}
      ${verifiedCrmAtWrite("?10", "?11")}
      AND EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id=1 AND last_outreach_id=?2)
    RETURNING reply_id`).bind(now, message.outreach_id, message.to, message.subject, message.text,
      message.reply.uid, message.reply.messageId, message.reply.contentHash, await sha256(message.reply.messageId),
      crm.snapshot, crm.hash).first();
  return result?.reply_id === message.outreach_id;
}
