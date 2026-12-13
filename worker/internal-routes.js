import { prepareMeeting, requestsStop } from './meeting-template.js';
/**
 * Muffin Data — internal outreach routes
 * ---------------------------------------
 * Mount from the existing Worker fetch handler BEFORE the asset handler:
 *
 *   import { handleInternalRequest } from './internal-routes.js';
 *
 *   export default {
 *     async fetch(request, env, ctx) {
 *       const internal = await handleInternalRequest(request, env);
 *       if (internal) return internal;
 *       // ... existing routing unchanged ...
 *     }
 *   };
 *
 * Required Worker secrets (one per automation, set once, zero cost):
 *   wrangler secret put INTERNAL_TOKEN_EMAIL_DESK
 *   wrangler secret put INTERNAL_TOKEN_COMMERCIAL_DESK
 *   wrangler secret put INTERNAL_TOKEN_EXEC_REPORT
 *
 * Workflow identity is derived SERVER-SIDE from which token matched. A caller
 * cannot elevate itself by sending a different X-Workflow-Id header; if the
 * header is present it must agree with the token, or the request is rejected.
 *
 * Endpoints (all POST, all authenticated, all fail-closed):
 *   POST /internal/outreach/readiness-check
 *   POST /internal/outreach/reserve
 *   POST /internal/outreach/dispatch
 *   POST /internal/outreach/outcome (operator reconciliation)
 *   POST /internal/suppressions/import
 *   POST /internal/suppressions/screen
 *   GET  /internal/outreach/status
 */

import {
  readinessCheck,
  reserveSend,
  recordSendOutcome,
  importSuppressions,
  screenSuppression,
  screenDuplicates,
  readSendGate,
  campaignPhase,
  normalizeEmail,
  normalizeDomain,
  appendAudit,
  failClosed,
  blockedResult,
  REASON_CODES,
  EMAIL_DESK_WORKFLOW,
  COMMERCIAL_DESK_WORKFLOW,
  EXEC_REPORT_WORKFLOW,
} from './outreach-governance.js';
import { classifyDispatchResult, validCommercialMessage } from './hostinger-mail.js';
import { checkInboxCrmLink, getSentProof, reconcileInbox, requestTransport } from './hostinger-intake.js';
import { approveThreadReply, dispatchThreadReply, reconcileThreadReply, reserveThreadReply, retrieveReplyThread } from './hostinger-replies.js';
import { approveProspectDraft } from './private-dispatch-queue.js';

const RATE_LIMIT_PER_MINUTE = 30;
const MAX_BODY_BYTES = 64 * 1024;
const RECONCILIATION_OPERATOR = 'muffin-data-outreach-operator';
const OPERATOR_STATES = ['expired', 'reconciled_sent', 'reconciled_not_sent'];

/* --------------------------- helpers --------------------------- */

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      ...extraHeaders,
    },
  });
}

/** Constant-time string comparison. */
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function bearer(request) {
  const h = request.headers.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(h.trim());
  return m ? m[1].trim() : null;
}

/** Reject anything that is not a plain identifier — blocks SQL/JSON injection shapes. */
function isSafeId(value, max = 128) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && /^[A-Za-z0-9_.:-]+$/.test(value);
}

function isSafeUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const u = new URL(value);
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password;
  } catch {
    return false;
  }
}

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY_BYTES) throw new Error('payload_too_large');
  if (!request.body) return {};
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('payload_too_large');
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  if (!text) return {};
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('invalid_body'); }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid_body');
  return parsed;
}

/** D1-backed fixed-window rate limiter. Fails closed on error. */
async function rateLimit(db, key, at) {
  const now = new Date(at);
  const windowStart = new Date(Math.floor(now.getTime() / 60000) * 60000).toISOString();
  const row = await db.prepare(`
    INSERT INTO internal_rate_limit (bucket_key, window_start, hit_count) VALUES (?1, ?2, 1)
    ON CONFLICT(bucket_key) DO UPDATE SET
      hit_count = CASE WHEN window_start = excluded.window_start THEN hit_count + 1 ELSE 1 END,
      window_start = excluded.window_start
    WHERE window_start < excluded.window_start OR (window_start = excluded.window_start AND hit_count < ?3)
    RETURNING hit_count`
  ).bind(key, windowStart, RATE_LIMIT_PER_MINUTE).first();
  return { allowed: !!row };
}

/* --------------------------- auth --------------------------- */

const ROUTE_POLICY = {
  '/internal/outreach/readiness-check': [EMAIL_DESK_WORKFLOW, COMMERCIAL_DESK_WORKFLOW, EXEC_REPORT_WORKFLOW],
  '/internal/outreach/reserve': [EMAIL_DESK_WORKFLOW],
  '/internal/outreach/dispatch': [EMAIL_DESK_WORKFLOW],
  '/internal/outreach/outcome': [RECONCILIATION_OPERATOR],
  '/internal/outreach/draft/approve': [RECONCILIATION_OPERATOR],
  '/internal/mail/inbox': [RECONCILIATION_OPERATOR],
  '/internal/mail/sent-evidence': [RECONCILIATION_OPERATOR],
  '/internal/mail/crm-link': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/prepare': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/opt-out': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/content': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/approve': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/reconcile': [RECONCILIATION_OPERATOR],
  '/internal/mail/reply/reserve': [EMAIL_DESK_WORKFLOW],
  '/internal/mail/reply/dispatch': [EMAIL_DESK_WORKFLOW],
  // Suppression import is a BUSINESS-DATA write. Email Desk only.
  // Commercial Desk and Executive Report are strictly read-only.
  '/internal/suppressions/import': [EMAIL_DESK_WORKFLOW],
  '/internal/suppressions/screen': [EMAIL_DESK_WORKFLOW, COMMERCIAL_DESK_WORKFLOW, EXEC_REPORT_WORKFLOW],
  '/internal/outreach/status': [EMAIL_DESK_WORKFLOW, COMMERCIAL_DESK_WORKFLOW, EXEC_REPORT_WORKFLOW],
};

/* --------------------------- identity --------------------------- */

/**
 * Each automation holds its OWN token. The workflow identity is therefore
 * established by the credential itself, not by a header the caller controls.
 */
const WORKFLOW_TOKEN_ENV = {
  [EMAIL_DESK_WORKFLOW]: 'INTERNAL_TOKEN_EMAIL_DESK',
  [COMMERCIAL_DESK_WORKFLOW]: 'INTERNAL_TOKEN_COMMERCIAL_DESK',
  [EXEC_REPORT_WORKFLOW]: 'INTERNAL_TOKEN_EXEC_REPORT',
  [RECONCILIATION_OPERATOR]: 'INTERNAL_TOKEN_OUTREACH_OPERATOR',
};

/** Returns the workflow id whose token matched, or null. Fails closed. */
function resolveWorkflow(request, env) {
  const token = bearer(request);
  if (!token) return null;
  let matched = null;
  for (const [workflowId, envKey] of Object.entries(WORKFLOW_TOKEN_ENV)) {
    const expected = env?.[envKey];
    if (!expected) continue;
    // Compare against every configured token so timing does not reveal which
    // workflow a token belongs to.
    if (timingSafeEqual(token, expected)) {
      if (matched) return null;
      matched = workflowId;
    }
  }
  return matched;
}

export async function dispatchOutreach(db, env, outreachId, clock, reviewedDraft = null) {
  if (env.APP_ENV !== 'production' || env.OUTREACH_SENDING_ENABLED !== 'true' ||
      !env.OUTREACH_TRANSPORT_KEY || !env.OUTREACH_TRANSPORT?.fetch) {
    return json({ ok: false, error: 'sending_unavailable' }, 503);
  }
  const claim = await recordSendOutcome(db, { outreachId, state: 'sending', now: clock(), includeMessage: true, reviewedDraft });
  if (!claim.ok) return json(claim, 409);
  const message = { ...claim.message, outreach_id: outreachId };
  if (!validCommercialMessage(message) || normalizeEmail(message.to) !== message.to) {
    await recordSendOutcome(db, { outreachId, state: 'failed', errorDetail: 'invalid_stored_message', now: clock() });
    return json({ ok: false, error: 'invalid_stored_message' }, 409);
  }

  let classification = { state: 'ambiguous' };
  try {
    classification = classifyDispatchResult(await requestTransport(env, '/send', message), outreachId);
  } catch {
    // A timeout or lost response can follow acceptance. Keep the gate closed.
  }
  const outcome = await recordSendOutcome(db, { outreachId, providerRef: outreachId, ...classification, now: clock() });
  if (!outcome.ok) return json(blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE]), 503);
  return json({ ...outcome, ok: outcome.state === 'accepted' }, outcome.state === 'accepted' ? 202 : 503);
}

/* --------------------------- handler --------------------------- */

export async function handleInternalRequest(request, env, clock = () => new Date().toISOString()) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/internal/')) return null;

  // 1. Auth — reject before touching the database.
  const workflowId = resolveWorkflow(request, env);
  if (!workflowId) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }

  // A supplied X-Workflow-Id is only a cross-check; it can never grant identity.
  const claimed = request.headers.get('x-workflow-id');
  if (claimed && claimed !== workflowId) {
    return json({ ok: false, error: 'forbidden', reason: REASON_CODES.WORKFLOW_NOT_AUTHORIZED }, 403);
  }

  const policy = ROUTE_POLICY[url.pathname];
  if (!policy) return json({ ok: false, error: 'not_found' }, 404);
  if (!policy.includes(workflowId)) {
    return json({ ok: false, error: 'forbidden', reason: REASON_CODES.WORKFLOW_NOT_AUTHORIZED }, 403);
  }

  const method = url.pathname === '/internal/outreach/status' ? 'GET' : 'POST';
  if (request.method !== method) {
    return json({ ok: false, error: 'method_not_allowed' }, 405, { allow: method });
  }

  const db = env?.DB;
  if (!db) {
    // Fail closed: no database, no decision.
    return json(blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE]), 503);
  }

  // 2. Rate limit
  try {
    const rl = await rateLimit(db, `${workflowId}:${url.pathname}`, clock());
    if (!rl.allowed) return json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': '60' });
  } catch {
    return json(blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE]), 503);
  }

  // 3. Route
  try {
    switch (url.pathname) {
      case '/internal/outreach/readiness-check': {
        const body = await readJson(request);
        if (!isSafeId(body.prospect_id)) return json({ ok: false, error: 'invalid_prospect_id' }, 400);

        const result = await failClosed(
          () => readinessCheck(db, { prospectId: body.prospect_id, workflowId, now: clock() }),
          { now: new Date().toISOString() }
        );
        const auditId = await appendAudit(db, {
          actor: workflowId,
          action: 'readiness.check',
          subject_type: 'prospect',
          subject_id: body.prospect_id,
          outcome: result.eligible ? 'allowed' : 'blocked',
          reason_codes: result.blocking_reasons,
          detail: { failed_checks: result.failed_checks },
          request_id: request.headers.get('cf-ray'),
        });
        const unavailable = result.blocking_reasons.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE);
        return json({ ok: !unavailable, ...result, audit_reference: auditId }, unavailable ? 503 : 200);
      }

      case '/internal/outreach/reserve': {
        const body = await readJson(request);
        if (!isSafeId(body.prospect_id) || !isSafeId(body.idempotency_key, 200)) {
          return json({ ok: false, error: 'invalid_request' }, 400);
        }
        const res = await failClosed(async () => {
          const reservation = await reserveSend(db, { prospectId: body.prospect_id, workflowId, idempotencyKey: body.idempotency_key, now: clock() });
          return { eligible: reservation.reserved, ...reservation };
        });
        if ((res.blocking_reasons ?? res.reasons)?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE)) {
          return json(blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE]), 503);
        }
        await appendAudit(db, {
          actor: workflowId,
          action: 'reservation.attempt',
          subject_type: 'prospect',
          subject_id: body.prospect_id,
          outcome: res.eligible ? 'allowed' : 'blocked',
          reason_codes: res.reasons ?? res.blocking_reasons ?? [],
        });
        return json({ ok: res.eligible === true, ...res }, res.eligible ? 201 : 409);
      }

      case '/internal/outreach/dispatch': {
        const body = await readJson(request);
        if (!isSafeId(body.outreach_id)) return json({ ok: false, error: 'invalid_outreach_id' }, 400);
        return await dispatchOutreach(db, env, body.outreach_id, clock);
      }

      case '/internal/outreach/draft/approve': {
        if (env.APP_ENV !== 'production') return json({ ok: false, error: 'not_found' }, 404);
        const result = await approveProspectDraft(db, await readJson(request), clock());
        if (!result) return json({ ok: false, error: 'draft_not_approved' }, 409);
        await appendAudit(db, { actor: workflowId, action: 'outreach.draft.approve', subject_type: 'prospect',
          subject_id: result.prospect_id, outcome: 'allowed' });
        return json({ ok: true, ...result }, 201);
      }

      case '/internal/mail/inbox': {
        if (env.HOSTINGER_INBOUND_ENABLED !== 'true') return json({ ok: false, error: 'not_found' }, 404);
        const body = await readJson(request);
        if (!Number.isSafeInteger(body.page) || body.page < 1 || body.page > 10000 ||
            typeof body.since !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.since) ||
            !Number.isFinite(Date.parse(body.since))) return json({ ok: false, error: 'invalid_request' }, 400);
        return json({ ok: true, ...await reconcileInbox(db, env, body, clock()) });
      }

      case '/internal/mail/sent-evidence': {
        const body = await readJson(request);
        if (!isSafeId(body.outreach_id)) return json({ ok: false, error: 'invalid_outreach_id' }, 400);
        const proof = await getSentProof(db, env, body.outreach_id);
        if (!proof) return json({ ok: false, error: 'sent_evidence_unavailable' }, 409);
        const outcome = await recordSendOutcome(db, {
          outreachId: body.outreach_id, state: 'reconciled_sent', providerRef: proof, now: clock(),
        });
        if (!outcome.ok) return json(outcome, 409);
        await appendAudit(db, {
          actor: workflowId, action: 'hostinger.sent.reconcile', subject_type: 'outreach',
          subject_id: body.outreach_id, outcome: 'info',
        });
        return json(outcome);
      }

      case '/internal/mail/crm-link': {
        if (env.HOSTINGER_INBOUND_ENABLED !== 'true') return json({ ok: false, error: 'not_found' }, 404);
        const body = await readJson(request);
        const status = await checkInboxCrmLink(db, env, body.message_digest);
        if (status === 'link_verified') return json({ ok: true, status });
        return json({ ok: false, status }, status === 'invalid_message' ? 400 : 409);
      }

      case '/internal/mail/reply/prepare':
      case '/internal/mail/reply/opt-out':
      case '/internal/mail/reply/content':
      case '/internal/mail/reply/approve':
      case '/internal/mail/reply/reserve':
      case '/internal/mail/reply/dispatch':
      case '/internal/mail/reply/reconcile': {
        if (env.APP_ENV !== 'production' || env.HOSTINGER_INBOUND_ENABLED !== 'true') {
          return json({ ok: false, error: 'not_found' }, 404);
        }
        const operation = url.pathname.split('/').at(-1);
        if ((operation === 'reserve' || operation === 'dispatch') &&
            (env.OUTREACH_SENDING_ENABLED !== 'true' || !env.OUTREACH_TRANSPORT_KEY || !env.OUTREACH_TRANSPORT?.fetch)) {
          return json({ ok: false, error: 'sending_unavailable' }, 503);
        }
        const body = await readJson(request);
        if (operation === 'prepare' || operation === 'opt-out') {
          const thread = await retrieveReplyThread(db, env, body.message_digest);
          if (!thread) return json({ ok: false }, 409);
          if (operation === 'opt-out') {
            if (!requestsStop(thread.text)) return json({ ok: false }, 409);
            const result = await importSuppressions(db, [{ scope: 'email', email: thread.recipient,
              reason: 'explicit_opt_out', source: 'inbox', evidence_ref: body.message_digest }], workflowId);
            return json({ ok: result.imported === 1 });
          }
          const draft = prepareMeeting(body.slot);
          if (!draft || thread.uid === 54 || thread.answered || requestsStop(thread.text) ||
              (body.slot && Date.parse(body.slot) <= Date.parse(clock()))) return json({ ok: false }, 409);
          return json({ ok: true, ...draft, source_content_hash: thread.contentHash });
        }
        if (operation === 'content') {
          const thread = await retrieveReplyThread(db, env, body.message_digest);
          return thread ? json({ ok: true, ...thread }) : json({ ok: false, error: 'thread_unverified' }, 409);
        }
        let result;
        const now = clock();
        if (operation === 'approve') result = await approveThreadReply(db, env, body, now);
        if (operation === 'reserve') result = await reserveThreadReply(db, body.reply_id, now);
        if (operation === 'dispatch') result = await dispatchThreadReply(db, env, body.reply_id, now);
        if (operation === 'reconcile') result = await reconcileThreadReply(db, env, body, now);
        if (!result) return json({ ok: false, error: 'reply_preconditions_failed' }, 409);
        if (result.already_reconciled) return json({ ok: true, ...result });
        await appendAudit(db, {
          actor: workflowId, action: 'hostinger.reply.' + operation, subject_type: 'reply',
          subject_id: result.reply_id, outcome: 'info', detail: { state: result.state },
        });
        const accepted = result.state === 'accepted';
        return json({ ok: operation !== 'dispatch' || accepted, ...result },
          operation === 'dispatch' ? (accepted ? 202 : 503) : 200);
      }

      case '/internal/outreach/outcome': {
        const body = await readJson(request);
        if (!isSafeId(body.outreach_id)) return json({ ok: false, error: 'invalid_outreach_id' }, 400);
        if (!OPERATOR_STATES.includes(body.state)) {
          return json({ ok: false, error: 'invalid_state', allowed: OPERATOR_STATES }, 400);
        }
        const ledgerRow = await db
          .prepare(`SELECT sending_workflow FROM outreach_ledger WHERE outreach_id = ?1`)
          .bind(body.outreach_id)
          .first();
        if (!ledgerRow) return json({ ok: false, error: 'outreach_not_found' }, 404);
        if (ledgerRow.sending_workflow !== EMAIL_DESK_WORKFLOW) {
          return json({ ok: false, error: 'forbidden', reason: REASON_CODES.WORKFLOW_NOT_AUTHORIZED }, 403);
        }
        const res = await recordSendOutcome(db, {
          outreachId: body.outreach_id,
          state: body.state,
          providerRef: isSafeId(body.provider_ref, 200) ? body.provider_ref : null,
          now: clock(),
          workflowId: EMAIL_DESK_WORKFLOW,
        });
        if (!res.ok) return json(res, 409);
        await appendAudit(db, {
          actor: workflowId,
          action: 'outcome.record',
          subject_type: 'outreach',
          subject_id: body.outreach_id,
          outcome: 'info',
          detail: { state: body.state },
        });
        return json({ ok: !res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE), ...res }, res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE) ? 503 : 200);
      }

      case '/internal/suppressions/import': {
        const body = await readJson(request);
        if (!Array.isArray(body.records) || body.records.length > 500) {
          return json({ ok: false, error: 'invalid_records' }, 400);
        }
        const clean = [];
        for (const rec of body.records) {
          if (!rec || typeof rec !== 'object') continue;
          const scope = rec.scope === 'domain' ? 'domain' : 'email';
          const email = scope === 'email' ? normalizeEmail(rec.email) : null;
          const domain = scope === 'domain' ? normalizeDomain(rec.domain) : null;
          if (scope === 'email' && !email) continue;
          if (scope === 'domain' && !domain) continue;
          if (rec.evidence_ref && !isSafeId(String(rec.evidence_ref), 200) && !isSafeUrl(String(rec.evidence_ref))) continue;
          clean.push({
            scope,
            email,
            domain,
            reason: String(rec.reason || 'other_documented_restriction'),
            source: String(rec.source || 'import').slice(0, 60),
            evidence_ref: rec.evidence_ref ? String(rec.evidence_ref).slice(0, 200) : null,
            status: rec.status === 'pending_reverification' ? 'pending_reverification' : 'active',
            verified_at: rec.verified_at ?? null,
            verification_source: rec.verification_source ?? null,
          });
        }
        const res = await importSuppressions(db, clean, workflowId);
        return json({ ok: true, ...res, rejected: body.records.length - clean.length });
      }

      case '/internal/suppressions/screen': {
        const body = await readJson(request);
        const email = normalizeEmail(body.email);
        const domain = normalizeDomain(body.domain || (email ? email.split('@')[1] : ''));
        const recipientDomain = email?.split('@')[1];
        if (!email && !domain) return json({ ok: false, error: 'invalid_target' }, 400);
        const res = await failClosed(async () => {
          const s = await screenSuppression(db, email, domain);
          if (recipientDomain && recipientDomain !== domain) {
            const recipient = await screenSuppression(db, email, recipientDomain);
            s.blocked ||= recipient.blocked;
            s.reasons.push(...recipient.reasons);
          }
          const d = email && domain ? await screenDuplicates(db, { emailNorm: email, domainNorm: domain }) : { blocked: false, reasons: [], evidence: {} };
          return {
            eligible: false,
            screening_clear: !s.blocked && !d.blocked,
            suppressed: s.blocked,
            duplicate: d.blocked,
            blocking_reasons: [...new Set([...s.reasons, ...d.reasons])],
            evidence: d.evidence,
            verification_timestamp: new Date().toISOString(),
          };
        });
        return json({ ok: !res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE), ...res }, res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE) ? 503 : 200);
      }

      case '/internal/outreach/status': {
        const res = await failClosed(async () => {
          const { gate, open } = await readSendGate(db);
          const counts = await db
            .prepare(
              `SELECT qualification_status AS status, count(*) AS c
                 FROM prospect_queue GROUP BY qualification_status`
            )
            .all();
          const sup = await db
            .prepare(`SELECT status, count(*) AS c FROM email_suppressions GROUP BY status`)
            .all();
          return {
            eligible: true,
            campaign_phase: campaignPhase(new Date().toISOString()).phase,
            last_send_at: gate?.last_send_at ?? null,
            open_ledger_entries: open.length,
            prospects_by_status: counts?.results ?? [],
            suppressions_by_status: sup?.results ?? [],
            verification_timestamp: new Date().toISOString(),
          };
        });
        return json({ ok: !res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE), ...res }, res.blocking_reasons?.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE) ? 503 : 200);
      }

      default:
        return json({ ok: false, error: 'not_found' }, 404);
    }
  } catch (err) {
    const msg = String(err?.message ?? err);
    const status = msg === 'payload_too_large' ? 413 : msg === 'invalid_body' ? 400 : 503;
    if (status === 503) return json(blockedResult([REASON_CODES.DATA_SOURCE_UNAVAILABLE]), 503);
    return json({ ok: false, error: msg }, status);
  }
}
