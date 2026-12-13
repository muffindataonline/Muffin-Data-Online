/**
 * Muffin Data — Outreach Governance core
 * ---------------------------------------
 * Fail-closed readiness gate, suppression screening, duplicate screening,
 * atomic send reservation and campaign-window enforcement.
 *
 * Design rules baked in here:
 *  - Every exported entry point is wrapped in a fail-closed guard. Any thrown
 *    error, missing table, missing binding or timeout resolves to BLOCKED.
 *  - No function in this module sends email. It only decides and records.
 *  - Only `muffin-data-email-desk` may acquire a production sending reservation.
 */

export const EMAIL_DESK_WORKFLOW = 'muffin-data-email-desk';
export const COMMERCIAL_DESK_WORKFLOW = 'muffin-data-commercial-desk';
export const EXEC_REPORT_WORKFLOW = 'muffin-data-executive-report';

export const ALLOWED_SEND_WORKFLOWS = [EMAIL_DESK_WORKFLOW];

/**
 * Table classification.
 *
 * BUSINESS_TABLES hold commercial records. Read-only workflows (Commercial Desk,
 * Executive Report) must never cause a write to any of these.
 *
 * TELEMETRY_TABLES hold infrastructure security telemetry only: audit trail and
 * rate-limit counters. A read-only endpoint may write here — that is what makes
 * it auditable — but such a write is NOT a business-data write and must never be
 * conflated with one.
 */
export const BUSINESS_TABLES = Object.freeze([
  'prospect_queue',
  'email_suppressions',
  'outreach_ledger',
  'outreach_send_gate',
  'crm_duplicate_review',
  'crm_evidence_checkpoint',
]);

export const TELEMETRY_TABLES = Object.freeze(['outreach_audit_log', 'internal_rate_limit']);

export const CAMPAIGN = Object.freeze({
  launchAuthorizedAt: '2026-12-07T16:17:00.000Z',
  automatedSendingAuthorizedAt: '2026-12-08T17:42:00.000Z',
  coldOutreachLastDayIST: '2026-12-25',
  followUpOnlyFirstDayIST: '2026-12-26',
  followUpOnlyLastDayIST: '2026-12-31',
  hardStopAfterIST: '2026-12-31',
  minIntervalMinutes: 60,
  reservationTtlMinutes: 15,
  senderIdentity: 'hello@muffindata.online',
});

export const REASON_CODES = Object.freeze({
  FOUNDER_AUTH_MISSING: 'FOUNDER_AUTH_MISSING',
  CAMPAIGN_WINDOW_CLOSED: 'CAMPAIGN_WINDOW_CLOSED',
  CAMPAIGN_NOT_AUTHORIZED: 'CAMPAIGN_NOT_AUTHORIZED',
  CHANNEL_UNVERIFIED: 'CHANNEL_UNVERIFIED',
  SOURCE_EVIDENCE_MISSING: 'SOURCE_EVIDENCE_MISSING',
  QUALIFICATION_INCOMPLETE: 'QUALIFICATION_INCOMPLETE',
  LAWFUL_BASIS_MISSING: 'LAWFUL_BASIS_MISSING',
  DRAFT_MISSING: 'DRAFT_MISSING',
  DRAFT_UNVERIFIED: 'DRAFT_UNVERIFIED',
  SENDER_IDENTITY_INVALID: 'SENDER_IDENTITY_INVALID',
  CONTACT_DUPLICATE: 'CONTACT_DUPLICATE',
  COMPANY_DUPLICATE: 'COMPANY_DUPLICATE',
  DUPLICATE_AMBIGUOUS: 'DUPLICATE_AMBIGUOUS',
  SUPPRESSED: 'SUPPRESSED',
  SUPPRESSION_UNVERIFIED: 'SUPPRESSION_UNVERIFIED',
  BOUNCE_HISTORY: 'BOUNCE_HISTORY',
  TEMPORARY_DELIVERY_FAILURE: 'TEMPORARY_DELIVERY_FAILURE',
  ACTIVE_CONVERSATION: 'ACTIVE_CONVERSATION',
  PREVIOUS_OUTREACH: 'PREVIOUS_OUTREACH',
  RATE_LIMITED_60MIN: 'RATE_LIMITED_60MIN',
  UNRECONCILED_SEND: 'UNRECONCILED_SEND',
  CONCURRENT_RESERVATION: 'CONCURRENT_RESERVATION',
  WORKFLOW_NOT_AUTHORIZED: 'WORKFLOW_NOT_AUTHORIZED',
  DATA_SOURCE_UNAVAILABLE: 'DATA_SOURCE_UNAVAILABLE',
  IDEMPOTENCY_REPLAY: 'IDEMPOTENCY_REPLAY',
  PROSPECT_NOT_FOUND: 'PROSPECT_NOT_FOUND',
  NEXT_CONTACT_NOT_DUE: 'NEXT_CONTACT_NOT_DUE',
});

/* ------------------------------------------------------------------ */
/* Normalisation helpers                                              */
/* ------------------------------------------------------------------ */

// Conservative blocking only. Never use a tag-stripped key to authorize, route or merge.
// SQL expressions here are fixed column names or placeholders, never user data.
export function sameSuppressionMailbox(left, right) {
  const key = col => `lower(CASE WHEN instr(${col}, '+') BETWEEN 2 AND instr(${col}, '@') - 1
    THEN substr(${col}, 1, instr(${col}, '+') - 1) || substr(${col}, instr(${col}, '@'))
    ELSE ${col} END)`;
  return `(${key(left)} = ${key(right)})`;
}

function checkedRows(result) {
  if (result?.success !== true || !Array.isArray(result.results)) throw new Error('screening_unavailable');
  return result.results;
}

export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  const at = trimmed.lastIndexOf('@');
  if (at < 1 || at !== trimmed.indexOf('@') || at === trimmed.length - 1 || trimmed.length > 254) return null;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1).replace(/\.+$/, '');
  if (local.length > 64 || /[\s\x00-\x1f\x7f]/.test(local) || !validDomain(domain)) return null;
  return `${local}@${domain}`;
}

export function emailDomain(emailNorm) {
  if (!emailNorm) return null;
  const at = emailNorm.lastIndexOf('@');
  return at < 0 ? null : emailNorm.slice(at + 1);
}

function validDomain(value) {
  return value.length <= 253 && value.includes('.') && value.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
}

export function normalizeDomain(value) {
  if (typeof value !== 'string') return null;
  let d = value.trim().toLowerCase();
  d = d.replace(/^https?:\/\//, '').replace(/^www\./, '');
  d = d.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  d = d.replace(/\.+$/, '');
  if (!validDomain(d)) return null;
  return d;
}

/** Convert a UTC instant to the Asia/Kolkata calendar date (YYYY-MM-DD). */
export function istDate(iso) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const shifted = new Date(t + 5.5 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Campaign phase for a given instant.
 *  - 'cold_outreach'   : on/before 2026-12-25 IST
 *  - 'followup_only'   : 2026-12-26 .. 2026-12-31 IST
 *  - 'closed'          : after 2026-12-31 IST
 */
export function campaignPhase(nowIso) {
  const day = istDate(nowIso);
  const instant = Date.parse(nowIso);
  const closed = { coldOutreachAllowed: false, inboundReplyAllowed: false };
  if (!day || !Number.isFinite(instant)) {
    return { phase: 'closed', ...closed, reason: REASON_CODES.CAMPAIGN_WINDOW_CLOSED };
  }
  if (instant < Date.parse(CAMPAIGN.launchAuthorizedAt) || instant < Date.parse(CAMPAIGN.automatedSendingAuthorizedAt)) {
    return { phase: 'not_authorized', ...closed, reason: REASON_CODES.CAMPAIGN_NOT_AUTHORIZED, day };
  }
  if (day <= CAMPAIGN.coldOutreachLastDayIST) {
    return { phase: 'cold_outreach', coldOutreachAllowed: true, inboundReplyAllowed: true, day };
  }
  if (day <= CAMPAIGN.followUpOnlyLastDayIST) {
    return { phase: 'followup_only', ...closed, reason: REASON_CODES.CAMPAIGN_WINDOW_CLOSED, day };
  }
  return { phase: 'closed', ...closed, reason: REASON_CODES.CAMPAIGN_WINDOW_CLOSED, day };
}

export function minutesBetween(aIso, bIso) {
  const a = new Date(aIso).getTime();
  const b = new Date(bIso).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return (b - a) / 60000;
}

export function newId(prefix) {
  const rand = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}${hex}`;
}

/* ------------------------------------------------------------------ */
/* Fail-closed guard                                                  */
/* ------------------------------------------------------------------ */

export function blockedResult(reasonCodes, extra = {}) {
  return {
    eligible: false,
    decision: 'BLOCKED',
    passed_checks: extra.passed_checks ?? [],
    failed_checks: extra.failed_checks ?? [],
    missing_evidence: extra.missing_evidence ?? [],
    blocking_reasons: reasonCodes,
    verification_timestamp: extra.now ?? new Date().toISOString(),
    audit_reference: extra.audit_reference ?? null,
  };
}

/**
 * Wraps an async evaluator so that ANY failure yields a BLOCKED verdict.
 * This is the single most important safety property of the module.
 */
export async function failClosed(fn, context = {}) {
  try {
    const result = await fn();
    if (!result || typeof result !== 'object' || typeof result.eligible !== 'boolean') {
      return blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE], context);
    }
    return result;
  } catch {
    return blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE], context);
  }
}

/* ------------------------------------------------------------------ */
/* Suppression screening                                              */
/* ------------------------------------------------------------------ */

/**
 * Returns { blocked, reasons, rows } for an email + domain pair.
 * Missing suppression data is NOT treated as consent: if the register cannot
 * be read, the caller receives blocked=true.
 */
export async function screenSuppression(db, emailNorm, domainNorm) {
  if (!db) throw new Error('db_binding_missing');
  const rows = await db
    .prepare(
      `SELECT suppression_id, scope, reason, status, email_norm, domain_norm
         FROM email_suppressions
        WHERE status IN ('active','pending_reverification')
          AND ( (scope = 'email'  AND ${sameSuppressionMailbox('email_norm', '?1')})
             OR (scope = 'domain' AND domain_norm = ?2) )`
    )
    .bind(emailNorm, domainNorm)
    .all();

  const list = checkedRows(rows);
  if (list.length === 0) return { blocked: false, reasons: [], rows: [] };

  const reasons = [];
  for (const row of list) {
    if (row.status === 'pending_reverification') reasons.push(REASON_CODES.SUPPRESSION_UNVERIFIED);
    // A temporary SMTP failure is classified SEPARATELY from a permanent bounce.
    // Both block sending, but only the temporary one is retryable in principle,
    // and only after independent reverification.
    if (row.reason === 'hard_bounce' || row.reason === 'invalid_mailbox') {
      reasons.push(REASON_CODES.BOUNCE_HISTORY);
    } else if (row.reason === 'temporary_delivery_failure') {
      reasons.push(REASON_CODES.TEMPORARY_DELIVERY_FAILURE);
    }
    reasons.push(REASON_CODES.SUPPRESSED);
  }
  return { blocked: true, reasons: [...new Set(reasons)], rows: list };
}

/**
 * Idempotent suppression import. Repeated imports of the same
 * (scope, key, reason) update evidence instead of creating duplicates.
 */
export async function importSuppressions(db, records, actor = 'system') {
  if (!db) throw new Error('db_binding_missing');
  if (!Array.isArray(records)) throw new Error('records_must_be_array');

  const statements = [];
  const now = new Date().toISOString();

  for (const rec of records) {
    const scope = rec.scope === 'domain' ? 'domain' : 'email';
    const emailNorm = scope === 'email' ? normalizeEmail(rec.email) : null;
    const domainNorm = scope === 'domain' ? normalizeDomain(rec.domain) : null;
    if (scope === 'email' && !emailNorm) continue;
    if (scope === 'domain' && !domainNorm) continue;

    statements.push(
      db
        .prepare(
          `INSERT INTO email_suppressions
             (suppression_id, email_norm, domain_norm, suppression_key, scope, reason, source,
              evidence_ref, status, created_at, updated_at, verified_at,
              verification_source, audit_ref)
           VALUES (?1,?2,?3,?13,?4,?5,?6,?7,?8,?9,?9,?10,?11,?12)
           ON CONFLICT(scope, suppression_key, reason) DO UPDATE SET
             evidence_ref        = COALESCE(excluded.evidence_ref, email_suppressions.evidence_ref),
             status              = excluded.status,
             released_at         = NULL,
             release_authorized_by = NULL,
             release_evidence_ref = NULL,
             updated_at          = excluded.updated_at,
             verified_at         = COALESCE(excluded.verified_at, email_suppressions.verified_at),
             verification_source = COALESCE(excluded.verification_source, email_suppressions.verification_source),
             audit_ref           = COALESCE(excluded.audit_ref, email_suppressions.audit_ref)`
        )
        .bind(
          newId('sup'),
          emailNorm,
          domainNorm,
          scope,
          rec.reason,
          rec.source ?? 'import',
          rec.evidence_ref ?? null,
          rec.status ?? 'active',
          now,
          rec.verified_at ?? null,
          rec.verification_source ?? null,
          rec.audit_ref ?? null,
          scope === 'email' ? emailNorm : domainNorm
        )
    );
  }

  if (statements.length === 0) return { imported: 0 };
  await db.batch(statements);
  await appendAudit(db, {
    actor,
    action: 'suppression.import',
    subject_type: 'email_suppressions',
    outcome: 'info',
    detail: { attempted: records.length, written: statements.length },
  });
  return { imported: statements.length };
}

/* ------------------------------------------------------------------ */
/* Duplicate screening                                                */
/* ------------------------------------------------------------------ */

export async function screenDuplicates(db, { emailNorm, domainNorm, companyName, excludeProspectId = null }) {
  if (!db) throw new Error('db_binding_missing');

  // When screening a prospect that is already in the queue, its own row must be
  // excluded — otherwise every prospect would match itself and be reported as a
  // duplicate of itself, making ELIGIBLE unreachable.
  const self = excludeProspectId ?? '';

  const byEmail = await db
    .prepare(
      `SELECT prospect_id, qualification_status FROM prospect_queue
        WHERE ${sameSuppressionMailbox('business_email_norm', '?1')} AND prospect_id <> ?2`
    )
    .bind(emailNorm, self)
    .all();

  const byDomain = await db
    .prepare(
      `SELECT prospect_id, qualification_status FROM prospect_queue
        WHERE company_domain_norm = ?1 AND prospect_id <> ?2`
    )
    .bind(domainNorm, self)
    .all();

  const crmEmail = await db
    .prepare(`SELECT email, hubspot_contact_id FROM crm_lead_links WHERE ${sameSuppressionMailbox('email', '?1')}`)
    .bind(emailNorm)
    .all();

  const crmDomain = await db
    .prepare(
      `SELECT review_id, status FROM crm_duplicate_review
        WHERE match_type = 'domain' AND match_key = ?1 AND status IN ('open','confirmed_duplicate','merged_manually')`
    )
    .bind(domainNorm)
    .all();

  const emailHits = checkedRows(byEmail);
  const domainHits = checkedRows(byDomain);
  const crmEmailHits = checkedRows(crmEmail);
  const crmDomainHits = checkedRows(crmDomain);

  const reasons = [];
  if (emailHits.length > 0 || crmEmailHits.length > 0) reasons.push(REASON_CODES.CONTACT_DUPLICATE);
  if (domainHits.length > 0) reasons.push(REASON_CODES.COMPANY_DUPLICATE);
  if (crmDomainHits.length > 0) reasons.push(REASON_CODES.DUPLICATE_AMBIGUOUS);

  return {
    blocked: reasons.length > 0,
    reasons,
    evidence: {
      prospect_email_matches: emailHits.length,
      prospect_domain_matches: domainHits.length,
      crm_contact_matches: crmEmailHits.length,
      crm_open_domain_reviews: crmDomainHits.length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Send-gate state                                                    */
/* ------------------------------------------------------------------ */

export async function readSendGate(db) {
  if (!db) throw new Error('db_binding_missing');
  const gate = await db.prepare(`SELECT last_send_at, last_outreach_id FROM outreach_send_gate WHERE gate_id = 1`).first();
  const open = await db
    .prepare(
      `SELECT outreach_id, state, reservation_at, reservation_expires_at
         FROM outreach_ledger
        WHERE state NOT IN ('reconciled_sent','reconciled_not_sent')
        ORDER BY reservation_at DESC
        LIMIT 5`
    )
    .all();
  if (!gate) throw new Error('send_gate_missing');
  return { gate, open: open?.results ?? [] };
}

/* ------------------------------------------------------------------ */
/* Readiness check (the mandatory pre-send gate)                      */
/* ------------------------------------------------------------------ */

/**
 * @param {D1Database} db
 * @param {{ prospectId: string, workflowId: string, now?: string, senderIdentity?: string }} opts
 */
export const CRM_SNAPSHOT_SQL = `SELECT COALESCE(json_group_array(json_array(email, hubspot_contact_id,
  submission_id, inbox_uid, classification, verified_at)), '[]') AS snapshot
  FROM (SELECT * FROM crm_lead_links ORDER BY email COLLATE NOCASE)`;

export async function verifiedCrmSnapshot(db, now) {
  const checkpoint = await db.prepare(`SELECT snapshot_sha256 FROM crm_evidence_checkpoint
    WHERE checkpoint_id = 1 AND julianday(verified_at) <= julianday(?1)
      AND julianday(verified_at) > julianday(?1, '-24 hours')`).bind(now).first();
  if (!checkpoint) return null;
  const { snapshot } = await db.prepare(CRM_SNAPSHOT_SQL).first();
  const rows = JSON.parse(snapshot);
  if (rows.some(([email, contactId, , , classification, verified]) =>
    !normalizeEmail(email) || !contactId?.trim() || !classification?.trim() ||
    !Number.isFinite(Date.parse(verified)) || Date.parse(verified) > Date.parse(now))) return null;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(snapshot)));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hash === checkpoint.snapshot_sha256 ? { snapshot, hash } : null;
}

export const verifiedCrmAtWrite = (snapshotParam, hashParam) => `
  AND (${CRM_SNAPSHOT_SQL}) = ${snapshotParam}
  AND EXISTS (SELECT 1 FROM crm_evidence_checkpoint c
    WHERE c.checkpoint_id = 1 AND c.snapshot_sha256 = ${hashParam}
      AND julianday(c.verified_at) <= julianday(?1)
      AND julianday(c.verified_at) > julianday(?1, '-24 hours'))`;

export async function readinessCheck(db, opts) {
  const now = opts.now ?? new Date().toISOString();
  const passed = [];
  const failed = [];
  const missing = [];
  const reasons = [];

  const fail = (check, code, evidence) => {
    failed.push(check);
    reasons.push(code);
    if (evidence) missing.push(evidence);
  };
  const pass = (check) => passed.push(check);

  // 1. Workflow authorization
  if (!ALLOWED_SEND_WORKFLOWS.includes(opts.workflowId)) {
    fail('workflow_authorized', REASON_CODES.WORKFLOW_NOT_AUTHORIZED, `workflow:${opts.workflowId}`);
  } else {
    pass('workflow_authorized');
  }

  // 2. Campaign window
  const window = campaignPhase(now);
  if (!window.coldOutreachAllowed) {
    fail('campaign_window', window.reason ?? REASON_CODES.CAMPAIGN_WINDOW_CLOSED, `phase:${window.phase}`);
  } else {
    pass('campaign_window');
  }

  // 3. Prospect record
  const p = await db.prepare(`SELECT * FROM prospect_queue WHERE prospect_id = ?1`).bind(opts.prospectId).first();
  if (!p) {
    fail('prospect_exists', REASON_CODES.PROSPECT_NOT_FOUND, 'prospect_queue row');
    return blockedResult([...new Set(reasons)], {
      now,
      passed_checks: passed,
      failed_checks: failed,
      missing_evidence: missing,
    });
  }

  // 4. Founder authorization
  if (p.founder_authorization_status === 'authorized' && Date.parse(p.founder_authorized_at) <= Date.parse(now)) pass('founder_authorization');
  else fail('founder_authorization', REASON_CODES.FOUNDER_AUTH_MISSING, 'founder_authorized_at');

  // 5. Channel verification
  if (p.contact_verification_status === 'published_verified' || p.contact_verification_status === 'authorized_verified') {
    pass('channel_verified');
  } else {
    fail('channel_verified', REASON_CODES.CHANNEL_UNVERIFIED, 'contact_verification_status');
  }

  // 6. Source evidence
  if (p.contact_source_url && p.source_verified_at) pass('source_evidence');
  else fail('source_evidence', REASON_CODES.SOURCE_EVIDENCE_MISSING, 'contact_source_url + source_verified_at');

  // 7. Qualification
  if (p.qualification_status === 'ELIGIBLE') pass('qualification');
  else fail('qualification', REASON_CODES.QUALIFICATION_INCOMPLETE, `qualification_status:${p.qualification_status}`);

  if (p.operational_readiness_status !== 'ready' || !p.business_email_norm || !p.company_domain_norm)
    fail('operational_readiness', REASON_CODES.QUALIFICATION_INCOMPLETE, 'operational_readiness_status or recipient');

  // 8. Lawful basis
  if (p.lawful_outreach_basis?.trim() && Number.isFinite(Date.parse(p.lawful_outreach_assessed_at)) &&
      Date.parse(p.lawful_outreach_assessed_at) <= Date.parse(now)) pass('lawful_basis');
  else fail('lawful_basis', REASON_CODES.LAWFUL_BASIS_MISSING, 'lawful_outreach_basis + lawful_outreach_assessed_at');
  if (!p.consent_evidence_ref?.trim() || !Number.isFinite(Date.parse(p.consent_verified_at)) ||
      Date.parse(p.consent_verified_at) > Date.parse(now)) {
    fail('consent', REASON_CODES.LAWFUL_BASIS_MISSING, 'consent_evidence_ref + consent_verified_at');
  }

  // 9. Draft
  if (p.email_draft_subject && p.email_draft_body && p.email_draft_body.trim().length > 0) pass('draft_present');
  else fail('draft_present', REASON_CODES.DRAFT_MISSING, 'email_draft_subject + email_draft_body');
  if (Date.parse(p.draft_verified_at) <= Date.parse(now)) pass('draft_verified');
  else fail('draft_verified', REASON_CODES.DRAFT_UNVERIFIED, 'draft_verified_at');

  // 10. Sender identity
  const sender = normalizeEmail(opts.senderIdentity ?? CAMPAIGN.senderIdentity);
  if (sender === CAMPAIGN.senderIdentity) pass('sender_identity');
  else fail('sender_identity', REASON_CODES.SENDER_IDENTITY_INVALID, `sender:${sender}`);

  // 11. Duplicate screening
  if (p.company_duplicate_status === 'clear') pass('company_duplicate');
  else fail('company_duplicate', p.company_duplicate_status === 'ambiguous' ? REASON_CODES.DUPLICATE_AMBIGUOUS : REASON_CODES.COMPANY_DUPLICATE, 'company_duplicate_status');
  if (p.contact_duplicate_status === 'clear') pass('contact_duplicate');
  else fail('contact_duplicate', p.contact_duplicate_status === 'ambiguous' ? REASON_CODES.DUPLICATE_AMBIGUOUS : REASON_CODES.CONTACT_DUPLICATE, 'contact_duplicate_status');

  // 12. Live duplicate re-screen (defence in depth)
  const crm = Object.hasOwn(opts, 'crmEvidence') ? opts.crmEvidence : await verifiedCrmSnapshot(db, now);
  if (!crm) fail('crm_evidence', REASON_CODES.DATA_SOURCE_UNAVAILABLE, 'fresh_matching_crm_snapshot');
  const dup = await screenDuplicates(db, {
    emailNorm: p.business_email_norm,
    domainNorm: p.company_domain_norm,
    companyName: p.company_name,
    excludeProspectId: p.prospect_id,
  });
  if (dup.blocked) {
    for (const code of dup.reasons) {
      if (!reasons.includes(code)) reasons.push(code);
    }
    failed.push('live_duplicate_screen');
  } else {
    pass('live_duplicate_screen');
  }

  // 13. Suppression register
  const sup = await screenSuppression(db, p.business_email_norm, p.company_domain_norm);
  const recipientDomain = emailDomain(p.business_email_norm);
  if (recipientDomain && recipientDomain !== p.company_domain_norm) {
    const extra = await screenSuppression(db, p.business_email_norm, recipientDomain);
    sup.blocked ||= extra.blocked;
    sup.reasons.push(...extra.reasons);
  }
  if (sup.blocked) {
    for (const code of sup.reasons) if (!reasons.includes(code)) reasons.push(code);
    failed.push('suppression_register');
    missing.push('suppression_clear_evidence');
  } else if (p.suppression_status === 'clear') {
    pass('suppression_register');
  } else {
    fail('suppression_register', REASON_CODES.SUPPRESSION_UNVERIFIED, 'suppression_status');
  }

  // 14. Previous outreach / commercial conversation
  if (p.previous_outreach_status === 'active_conversation') {
    fail('previous_outreach', REASON_CODES.ACTIVE_CONVERSATION, 'previous_outreach_status');
  } else if (p.previous_outreach_status === 'bounced') {
    fail('previous_outreach', REASON_CODES.BOUNCE_HISTORY, 'previous_outreach_status');
  } else if (p.previous_outreach_status === 'unknown') {
    fail('previous_outreach', REASON_CODES.SUPPRESSION_UNVERIFIED, 'previous_outreach_status');
  } else {
    pass('previous_outreach');
  }

  // 15. Next eligible contact timestamp
  if (p.next_eligible_contact_at) {
    const mins = minutesBetween(p.next_eligible_contact_at, now);
    if (mins === null || mins < 0) fail('next_contact_due', REASON_CODES.NEXT_CONTACT_NOT_DUE, 'next_eligible_contact_at');
    else pass('next_contact_due');
  } else {
    pass('next_contact_due');
  }

  const contacted = await db.prepare(`SELECT 1 FROM outreach_ledger WHERE prospect_id = ?1
    AND (state = 'reconciled_sent' OR error_detail LIKE 'permanent_rejection:recipient:%'
      OR error_detail LIKE 'permanent_rejection:acceptance:%') LIMIT 1`).bind(p.prospect_id).first();
  if (contacted) fail('previous_governed_send', REASON_CODES.PREVIOUS_OUTREACH, 'confirmed outreach already exists');

  // 16. Rolling 60-minute restriction + unreconciled sends
  const { gate, open } = await readSendGate(db);
  if (gate.last_send_at && gate.last_outreach_id !== opts.reservationId) {
    const mins = minutesBetween(gate.last_send_at, now);
    if (mins === null || mins < CAMPAIGN.minIntervalMinutes) {
      fail('rolling_60min', REASON_CODES.RATE_LIMITED_60MIN, `last_send_at:${gate.last_send_at}`);
    } else {
      pass('rolling_60min');
    }
  } else {
    pass('rolling_60min');
  }

  const unreconciled = open.filter((r) => r.state !== 'reserved');
  if (unreconciled.length > 0) {
    fail('unreconciled_send', REASON_CODES.UNRECONCILED_SEND, `open:${unreconciled.map((r) => r.state).join(',')}`);
  } else {
    pass('unreconciled_send');
  }

  const activeReservations = open.filter((r) => r.state === 'reserved' && r.outreach_id !== opts.reservationId);
  if (activeReservations.length > 0) {
    fail('concurrent_reservation', REASON_CODES.CONCURRENT_RESERVATION, `reserved:${activeReservations.length}`);
  } else {
    pass('concurrent_reservation');
  }

  const uniqueReasons = [...new Set(reasons)];
  return {
    eligible: uniqueReasons.length === 0,
    decision: uniqueReasons.length === 0 ? 'ELIGIBLE' : 'BLOCKED',
    prospect_id: p.prospect_id,
    campaign_phase: window.phase,
    passed_checks: passed,
    failed_checks: [...new Set(failed)],
    missing_evidence: [...new Set(missing)],
    blocking_reasons: uniqueReasons,
    verification_timestamp: now,
    audit_reference: null,
  };
}

/* ------------------------------------------------------------------ */
/* Atomic reservation                                                 */
/* ------------------------------------------------------------------ */

// Recheck mutable evidence at the database write boundary.
const CURRENT_PROSPECT = `
  p.qualification_status = 'ELIGIBLE' AND p.operational_readiness_status = 'ready'
  AND p.founder_authorization_status = 'authorized' AND julianday(p.founder_authorized_at) <= julianday(?1)
  AND p.business_email_norm IS NOT NULL AND p.company_domain_norm IS NOT NULL
  AND p.contact_verification_status IN ('published_verified','authorized_verified')
  AND p.contact_source_url IS NOT NULL AND p.source_verified_at IS NOT NULL
  AND length(trim(p.lawful_outreach_basis)) > 0 AND julianday(p.lawful_outreach_assessed_at) <= julianday(?1)
  AND length(trim(p.consent_evidence_ref)) > 0 AND julianday(p.consent_verified_at) <= julianday(?1)
  AND length(trim(p.email_draft_subject)) > 0 AND length(trim(p.email_draft_body)) > 0
  AND julianday(p.draft_verified_at) <= julianday(?1) AND p.suppression_status = 'clear'
  AND p.contact_duplicate_status = 'clear' AND p.company_duplicate_status = 'clear'
  AND p.previous_outreach_status IN ('none','contacted_no_reply')
  AND (p.next_eligible_contact_at IS NULL OR julianday(p.next_eligible_contact_at) <= julianday(?1))
  AND NOT EXISTS (SELECT 1 FROM email_suppressions s
    WHERE s.status IN ('active','pending_reverification') AND
      ((s.scope = 'email' AND ${sameSuppressionMailbox('s.email_norm', 'p.business_email_norm')}) OR
       (s.scope = 'domain' AND s.domain_norm IN (p.company_domain_norm,
          substr(p.business_email_norm, instr(p.business_email_norm, '@') + 1)))))
  AND NOT EXISTS (SELECT 1 FROM prospect_queue d WHERE d.prospect_id <> p.prospect_id
    AND (${sameSuppressionMailbox('d.business_email_norm', 'p.business_email_norm')} OR d.company_domain_norm = p.company_domain_norm))
  AND NOT EXISTS (SELECT 1 FROM crm_lead_links c WHERE ${sameSuppressionMailbox('c.email', 'p.business_email_norm')})
  AND NOT EXISTS (SELECT 1 FROM crm_duplicate_review c
    WHERE c.match_type = 'domain' AND c.match_key = p.company_domain_norm
      AND c.status IN ('open','confirmed_duplicate','merged_manually'))
  AND NOT EXISTS (SELECT 1 FROM outreach_ledger h WHERE h.prospect_id = p.prospect_id
    AND (h.state = 'reconciled_sent' OR h.error_detail LIKE 'permanent_rejection:recipient:%'
      OR h.error_detail LIKE 'permanent_rejection:acceptance:%'))`;

// NULL preserves the existing governance contract. Private dispatch always supplies the reviewed row.
const matchReviewedDraft = (parameter) => `(${parameter} IS NULL OR json_array(
  p.business_email_norm, p.email_draft_subject, p.email_draft_body, p.draft_verified_at, p.founder_authorized_at
) = ${parameter})`;
const privateReplyGate = `AND NOT EXISTS (SELECT 1 FROM hostinger_thread_replies
  WHERE state IN ('reserved','sending','accepted','ambiguous','failed','expired')
     OR (state = 'approved' AND julianday(approved_at) BETWEEN julianday(?1, '-1 day') AND julianday(?1)))`;

export async function reserveSend(db, { prospectId, workflowId, idempotencyKey, now, reviewedDraft = null }) {
  const at = new Date(now ?? Date.now()).toISOString();
  if (workflowId !== EMAIL_DESK_WORKFLOW) return { reserved: false, reasons: [REASON_CODES.WORKFLOW_NOT_AUTHORIZED] };
  if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 8) return { reserved: false, reasons: [REASON_CODES.IDEMPOTENCY_REPLAY] };
  const replay = () => db.prepare(`SELECT 1 FROM outreach_ledger WHERE idempotency_key = ?1`).bind(idempotencyKey).first();
  if (await replay()) return { reserved: false, reasons: [REASON_CODES.IDEMPOTENCY_REPLAY] };
  const crmEvidence = await verifiedCrmSnapshot(db, at);
  const ready = await readinessCheck(db, { prospectId, workflowId, now: at, crmEvidence });
  if (!ready.eligible) return { reserved: false, reasons: ready.blocking_reasons };
  const outreachId = newId('out');
  const expiresAt = new Date(Date.parse(at) + CAMPAIGN.reservationTtlMinutes * 60000).toISOString();
  const cutoff = new Date(Date.parse(at) - CAMPAIGN.minIntervalMinutes * 60000).toISOString();
  const result = await db.prepare(`
    INSERT INTO outreach_ledger (outreach_id, prospect_id, idempotency_key, sending_workflow, state,
                                  reservation_at, reservation_expires_at, created_at, updated_at)
    SELECT ?2, p.prospect_id, ?3, ?4, 'reserved', ?1, ?5, ?1, ?1
      FROM prospect_queue p JOIN outreach_send_gate g ON g.gate_id = 1
     WHERE p.prospect_id = ?6 AND (g.last_send_at IS NULL OR g.last_send_at <= ?7)
       AND NOT EXISTS (SELECT 1 FROM outreach_ledger WHERE state NOT IN ('reconciled_sent','reconciled_not_sent'))
       AND ${CURRENT_PROSPECT}
       ${verifiedCrmAtWrite('?8', '?9')}
       AND ${matchReviewedDraft('?10')}
       ${reviewedDraft === null ? '' : privateReplyGate}
    ON CONFLICT(idempotency_key) DO NOTHING
    RETURNING outreach_id`
  ).bind(at, outreachId, idempotencyKey, workflowId, expiresAt, prospectId, cutoff, crmEvidence.snapshot, crmEvidence.hash, reviewedDraft).first();
  if (result) return { reserved: true, outreach_id: outreachId, reservation_expires_at: expiresAt };
  if (await replay()) return { reserved: false, reasons: [REASON_CODES.IDEMPOTENCY_REPLAY] };
  const current = await readinessCheck(db, { prospectId, workflowId, now: at });
  return { reserved: false, reasons: current.eligible ? [REASON_CODES.DATA_SOURCE_UNAVAILABLE] : current.blocking_reasons };
}

const PRIOR_STATES = new Map([
  ['sending', ['reserved']],
  ['accepted', ['sending']],
  ['ambiguous', ['sending']],
  ['failed', ['sending']],
  ['expired', ['reserved']],
  ['reconciled_sent', ['sending','accepted','ambiguous','failed']],
  ['reconciled_not_sent', ['reserved','expired','failed']],
]);
export const OUTCOME_STATES = [...PRIOR_STATES.keys()];

export async function recordSendOutcome(db, { outreachId, state, providerRef, errorDetail, now, workflowId = EMAIL_DESK_WORKFLOW, includeMessage = false, reviewedDraft = null }) {
  const priorStates = PRIOR_STATES.get(state);
  if (!priorStates || workflowId !== EMAIL_DESK_WORKFLOW) return { ok: false, error: 'invalid_transition' };
  if (state.startsWith('reconciled_') && !providerRef?.trim()) return { ok: false, error: 'reconciliation_evidence_required' };
  const at = new Date(now ?? Date.now()).toISOString();
  let crmEvidence;
  if (state === 'sending') {
    const row = await db.prepare(`SELECT prospect_id FROM outreach_ledger WHERE outreach_id = ?1`).bind(outreachId).first();
    if (!row) return { ok: false, error: 'outreach_not_found' };
    crmEvidence = await verifiedCrmSnapshot(db, at);
    const ready = await readinessCheck(db, { prospectId: row.prospect_id, workflowId, now: at, reservationId: outreachId, crmEvidence });
    if (!ready.eligible) return { ok: false, error: 'pre_send_check_failed', blocking_reasons: ready.blocking_reasons };
  }
  const result = await db.prepare(`
    UPDATE outreach_ledger SET state = ?2,
       send_attempt_at = CASE WHEN ?2 = 'sending' THEN ?1 ELSE send_attempt_at END,
       provider_acceptance_status = CASE WHEN ?2 IN ('accepted','ambiguous') THEN ?2 ELSE provider_acceptance_status END,
       provider_message_ref = COALESCE(?3, provider_message_ref), error_detail = COALESCE(?4, error_detail), updated_at = ?1
      WHERE outreach_id = ?5 AND sending_workflow = ?6 AND updated_at <= ?1
        AND state IN (SELECT value FROM json_each(?7))
        AND (?2 <> 'expired' OR reservation_expires_at <= ?1)
        AND (?2 <> 'sending' OR (reservation_expires_at > ?1 AND
            EXISTS (SELECT 1 FROM outreach_send_gate WHERE gate_id = 1 AND last_outreach_id = ?5) AND
            EXISTS (SELECT 1 FROM prospect_queue p WHERE p.prospect_id = outreach_ledger.prospect_id
                    AND ${CURRENT_PROSPECT}
                    ${verifiedCrmAtWrite('?9', '?10')}
                    AND ${matchReviewedDraft('?11')})))
      RETURNING outreach_id, CASE WHEN ?8 AND state = 'sending' THEN
        (SELECT json_object('to', business_email_norm, 'subject', email_draft_subject, 'text', email_draft_body)
           FROM prospect_queue WHERE prospect_queue.prospect_id = outreach_ledger.prospect_id)
      END AS message`
  ).bind(at, state, providerRef ?? null, errorDetail ?? null, outreachId, workflowId,
    JSON.stringify(priorStates), includeMessage ? 1 : 0, crmEvidence?.snapshot ?? null, crmEvidence?.hash ?? null, reviewedDraft).first();
  if (!result) return { ok: false, error: 'invalid_transition_or_reservation' };
  const outcome = { ok: true, outreach_id: outreachId, state };
  if (includeMessage && result.message) outcome.message = JSON.parse(result.message);
  return outcome;
}

/* ------------------------------------------------------------------ */
/* Audit                                                              */
/* ------------------------------------------------------------------ */

export async function appendAudit(db, entry) {
  if (!db) return null;
  const auditId = newId('aud');
  try {
    await db
      .prepare(
        `INSERT INTO outreach_audit_log
           (audit_id, occurred_at, actor, action, subject_type, subject_id, outcome, reason_codes, detail, request_id)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`
      )
      .bind(
        auditId,
        entry.occurred_at ?? new Date().toISOString(),
        entry.actor ?? 'system',
        entry.action,
        entry.subject_type ?? null,
        entry.subject_id ?? null,
        entry.outcome ?? 'info',
        JSON.stringify(entry.reason_codes ?? []),
        JSON.stringify(entry.detail ?? {}),
        entry.request_id ?? null
      )
      .run();
  } catch {
    return null; // auditing must never break the gate; the gate already fails closed
  }
  return auditId;
}
