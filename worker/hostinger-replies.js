import { controlledDraft, requestsStop } from "./meeting-template.js";
import { campaignPhase, CAMPAIGN, newId, normalizeEmail, verifiedCrmAtWrite, verifiedCrmSnapshot } from "./outreach-governance.js";
import { classifyDispatchResult, validCommercialMessage, validContentHash, validMessageId } from "./hostinger-mail.js";
import { checkInboxCrmLink, requestTransport } from "./hostinger-intake.js";
import { sha256 } from "./mail-http.js";

const LIVE_STATES = "('reserved','sending','accepted','ambiguous','failed','expired')";
const CLEAR_SUPPRESSIONS = `NOT EXISTS (
  SELECT 1 FROM email_suppressions s WHERE s.status IN ('active','pending_reverification') AND
    ((s.scope = 'email' AND s.email_norm = r.recipient) OR
     (s.scope = 'domain' AND s.domain_norm = substr(r.recipient, instr(r.recipient, '@') + 1)))
)`;
const SOURCE_CURRENT = `EXISTS (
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

async function hasReviewedMeetingDraft(db, id, state) {
  const draft = await db.prepare("SELECT subject, body FROM hostinger_thread_replies WHERE reply_id = ?1 AND state = ?2")
    .bind(id, state).first();
  return !!draft && validMeetingDraft(draft.subject, draft.body);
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
  if (!validContentHash(input.source_content_hash) || !opaque(input.consent_ref) || !opaque(input.lawful_basis_ref) ||
      input.consent_ref === input.lawful_basis_ref || !controlledDraft(input.subject, input.text, now) ||
      !campaignPhase(now).inboundReplyAllowed || !validMeetingDraft(input.subject, input.text)) return null;
  const original = await retrieveReplyThread(db, env, input.message_digest);
  if (!original || original.uid === 54 || requestsStop(original.text) || original.answered || original.contentHash !== input.source_content_hash) return null;
  const crm = await verifiedCrmSnapshot(db, now);
  if (!crm || await checkInboxCrmLink(db, env, input.message_digest) !== "link_verified") return null;
  const id = newId("reply");
  if (!validCommercialMessage({ outreach_id: id, to: original.recipient, subject: input.subject, text: input.text })) return null;

  return db.prepare(`INSERT INTO hostinger_thread_replies
    (reply_id, message_digest, inbox_uid, source_message_id, source_content_hash, recipient,
      subject, body, consent_ref, lawful_basis_ref, approved_at, state, updated_at)
    SELECT ?2, r.message_digest, r.inbox_uid, ?3, ?4, r.recipient, ?5, ?6, ?7, ?8, ?1, 'approved', ?1
    FROM (SELECT message_digest, inbox_uid, sender_email AS recipient, received_at
      FROM hostinger_inbox_messages WHERE message_digest = ?9 AND inbox_uid = ?10 AND sender_email = ?11) r
    WHERE julianday(r.received_at) <= julianday(?1) AND ${CLEAR_SUPPRESSIONS} AND ${GENUINE_ENQUIRY}
      ${verifiedCrmAtWrite("?12", "?13")}
    ON CONFLICT DO NOTHING RETURNING reply_id, state`)
    .bind(now, id, original.messageId, original.contentHash, input.subject, input.text, input.consent_ref,
      input.lawful_basis_ref, input.message_digest, original.uid, original.recipient, crm.snapshot, crm.hash).first();
}

export async function reserveThreadReply(db, id, now) {
  if (!opaque(id) || !campaignPhase(now).inboundReplyAllowed || !await hasReviewedMeetingDraft(db, id, "approved")) return null;
  const crm = await verifiedCrmSnapshot(db, now);
  if (!crm) return null;
  const cutoff = new Date(Date.parse(now) - CAMPAIGN.minIntervalMinutes * 60000).toISOString();
  const expires = new Date(Date.parse(now) + CAMPAIGN.reservationTtlMinutes * 60000).toISOString();
  return db.prepare(`UPDATE hostinger_thread_replies AS r SET state = 'reserved', updated_at = ?1, expires_at = ?2
    WHERE reply_id = ?3 AND state = 'approved' AND ${freshApproval} AND ${CLEAR_SUPPRESSIONS} AND ${SOURCE_CURRENT}
      AND ${GENUINE_ENQUIRY} ${verifiedCrmAtWrite("?5", "?6")}
      AND EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id = 1 AND (last_send_at IS NULL OR last_send_at <= ?4))
      AND NOT EXISTS (SELECT 1 FROM outreach_ledger WHERE state NOT IN ('reconciled_sent','reconciled_not_sent'))
      AND NOT EXISTS (SELECT 1 FROM hostinger_thread_replies WHERE state IN ${LIVE_STATES})
    RETURNING reply_id, state, expires_at`).bind(now, expires, id, cutoff, crm.snapshot, crm.hash).first();
}

export async function dispatchThreadReply(db, env, id, now) {
  if (!opaque(id) || !campaignPhase(now).inboundReplyAllowed || !await hasReviewedMeetingDraft(db, id, "reserved")) return null;
  const crm = await verifiedCrmSnapshot(db, now);
  if (!crm) return null;
  const claim = await db.prepare(`UPDATE hostinger_thread_replies AS r SET state = 'sending', updated_at = ?1
    WHERE reply_id = ?2 AND state = 'reserved' AND updated_at <= ?1 AND expires_at > ?1
      AND ${freshApproval} AND ${CLEAR_SUPPRESSIONS} AND ${SOURCE_CURRENT}
      AND ${GENUINE_ENQUIRY} ${verifiedCrmAtWrite("?3", "?4")}
      AND EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id = 1 AND last_outreach_id = ?2)
    RETURNING recipient, subject, body, inbox_uid, source_message_id, source_content_hash`)
    .bind(now, id, crm.snapshot, crm.hash).first();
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
  const row = await db.prepare(`SELECT recipient, subject, body, source_message_id
    FROM hostinger_thread_replies WHERE reply_id = ?1 AND state IN ('sending','accepted','ambiguous')`)
    .bind(reply_id).first();
  if (!row) return null;
  const { proof } = await requestTransport(env, "/sent-evidence", {
    outreach_id: reply_id, to: row.recipient,
    thread: { messageId: row.source_message_id, subject: row.subject, text: row.body },
  });
  if (!validContentHash(proof)) return null;
  return db.prepare(`UPDATE hostinger_thread_replies SET state = 'reconciled_sent', proof = ?1, updated_at = ?2
    WHERE reply_id = ?3 AND updated_at <= ?2 AND state IN ('sending','accepted','ambiguous')
    RETURNING reply_id, state`).bind(proof, now, reply_id).first();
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
