/**
 * Muffin Data — outreach governance test suite
 * --------------------------------------------
 * Runs entirely offline against an in-memory SQLite database.
 * No network, no email provider, no D1, no cost.
 *
 *   node tests/run-tests.mjs
 *
 * Requires Node >= 22.5 (built-in node:sqlite).
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ShimD1, BrokenD1 } from './d1-shim.mjs';
import {
  readinessCheck,
  reserveSend,
  recordSendOutcome,
  importSuppressions,
  screenSuppression,
  failClosed,
  campaignPhase,
  CAMPAIGN,
  normalizeEmail,
  normalizeDomain,
  REASON_CODES,
  EMAIL_DESK_WORKFLOW,
  COMMERCIAL_DESK_WORKFLOW,
  EXEC_REPORT_WORKFLOW,
} from '../worker/outreach-governance.js';
import { handleInternalRequest } from '../worker/internal-routes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATION = readFileSync(join(__dirname, '../migrations/0005_outreach_governance.sql'), 'utf8');
// Rollbacks live OUTSIDE migrations/ so wrangler can never apply one forward.
const ROLLBACK = readFileSync(join(__dirname, '../rollbacks/0005_outreach_governance_rollback.sql'), 'utf8');

const TOKEN = 'test-token-0123456789abcdef';
const TOKEN_COMMERCIAL = 'test-token-commercial-0123456789';
const TOKEN_EXEC = 'test-token-exec-0123456789abcd';

/* ------------------------------------------------------------------ */
/* Legacy production schema (subset) — used for regression tests      */
/* ------------------------------------------------------------------ */
const LEGACY_SCHEMA = `
CREATE TABLE submissions (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  full_name TEXT, email TEXT NOT NULL, company TEXT, country TEXT, industry TEXT,
  payload TEXT NOT NULL, ip_hash TEXT, user_agent TEXT,
  status TEXT NOT NULL DEFAULT 'new', email_notified INTEGER NOT NULL DEFAULT 0);
CREATE TABLE crm_lead_links (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  hubspot_contact_id TEXT NOT NULL UNIQUE,
  submission_id TEXT, inbox_uid INTEGER, classification TEXT NOT NULL,
  verified_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE d1_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);
`;

function freshDb({ withLegacy = true } = {}) {
  const db = new ShimD1();
  if (withLegacy) db.exec(LEGACY_SCHEMA);
  db.exec(MIGRATION);
  db.exec(`INSERT INTO d1_migrations (name) VALUES ('0005_outreach_governance.sql')`);
  db.prepare(`INSERT INTO crm_evidence_checkpoint VALUES (1, '2026-12-10T05:00:00.000Z', ?1, 'synthetic-fixture')`)
    .bind(createHash('sha256').update('[]').digest('hex')).run();
  return db;
}

/* ------------------------------------------------------------------ */
/* Fixtures                                                           */
/* ------------------------------------------------------------------ */
const BASE = {
  prospect_id: 'prs_test001',
  company_name: 'Example AI Labs',
  company_domain_norm: 'example-ai.test',
  official_website: 'https://example-ai.test',
  business_email: 'partnerships@example-ai.test',
  business_email_norm: 'partnerships@example-ai.test',
  country: 'United States',
  jurisdiction: 'US-DE',
  prospect_category: 'ai_training_data_buyer',
  business_relevance: 'Licenses human-annotated training corpora.',
  demand_evidence_type: 'inferred',
  contact_source_url: 'https://example-ai.test/contact',
  source_verified_at: '2026-12-07T10:00:00.000Z',
  contact_verification_status: 'published_verified',
  company_duplicate_status: 'clear',
  contact_duplicate_status: 'clear',
  suppression_status: 'clear',
  previous_outreach_status: 'none',
  lawful_outreach_basis: 'B2B legitimate interest; published business channel; opt-out offered.',
  lawful_outreach_assessed_at: '2026-12-07T10:05:00.000Z',
  consent_evidence_ref: 'synthetic-consent-record',
  consent_verified_at: '2026-12-07T10:05:00.000Z',
  qualification_status: 'ELIGIBLE',
  priority: 10,
  email_draft_subject: 'Intro call — Muffin Data x Example AI Labs',
  email_draft_body: 'Hello, I am Example Sender, Founder of Muffin Data. Would you be open to a short introductory call? Please share a preferred date, time and timezone. Reply STOP to opt out.',
  draft_verified_at: '2026-12-07T10:10:00.000Z',
  founder_authorization_status: 'authorized',
  founder_authorized_at: '2026-12-07T21:47:00+05:30',
  operational_readiness_status: 'ready',
};

function seedProspect(db, overrides = {}) {
  const row = { ...BASE, ...overrides };
  const cols = Object.keys(row);
  const sql = `INSERT INTO prospect_queue (${cols.join(',')}) VALUES (${cols.map((_, i) => `?${i + 1}`).join(',')})`;
  db.prepare(sql).bind(...cols.map((c) => row[c])).run();
  return row;
}

const IN_WINDOW = '2026-12-10T06:00:00.000Z'; // 11:30 IST, inside cold-outreach window

/* ------------------------------------------------------------------ */
/* Runner                                                             */
/* ------------------------------------------------------------------ */
const results = [];
let current = null;

async function test(id, description, expected, fn) {
  current = { id, description, expected, actual: '', status: 'FAIL', evidence: '' };
  try {
    const actual = await fn();
    current.actual = actual ?? 'ok';
    current.status = 'PASS';
  } catch (err) {
    current.actual = `ERROR: ${String(err?.message ?? err)}`;
    current.status = 'FAIL';
  }
  current.evidence = `tests/run-tests.mjs#${id}`;
  results.push(current);
  current = null;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function expectBlocked(result, code) {
  assert(result.eligible === false, `expected eligible=false, got ${result.eligible}`);
  assert(
    result.blocking_reasons.includes(code),
    `expected reason ${code}, got [${result.blocking_reasons.join(',')}]`
  );
  return `blocked with ${result.blocking_reasons.join(',')}`;
}

/* ================================================================== */
/* Tests                                                              */
/* ================================================================== */

await test('T01', 'Verified eligible prospect', 'eligible = true', async () => {
  const db = freshDb();
  seedProspect(db);
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  assert(r.eligible === true, `expected eligible, got [${r.blocking_reasons.join(',')}]`);
  return `eligible=true, ${r.passed_checks.length} checks passed`;
});

await test('T02', 'Unverified official contact', 'block CHANNEL_UNVERIFIED', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', contact_verification_status='unverified' WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.CHANNEL_UNVERIFIED);
});

await test('T03', 'Missing source evidence', 'block SOURCE_EVIDENCE_MISSING', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', contact_source_url=NULL WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.SOURCE_EVIDENCE_MISSING);
});

await test('T04', 'Missing suppression verification', 'block SUPPRESSION_UNVERIFIED', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', suppression_status='unchecked' WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.SUPPRESSION_UNVERIFIED);
});

await test('T05', 'Explicit opt-out', 'block SUPPRESSED', async () => {
  const db = freshDb();
  seedProspect(db);
  await importSuppressions(db, [
    { scope: 'email', email: 'partnerships@example-ai.test', reason: 'explicit_opt_out', source: 'hostinger_inbox', evidence_ref: 'uid-42' },
  ]);
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.SUPPRESSED);
});

await test('T06', 'Domain-wide suppression', 'block SUPPRESSED', async () => {
  const db = freshDb();
  seedProspect(db);
  await importSuppressions(db, [
    { scope: 'domain', domain: 'example-ai.test', reason: 'do_not_contact_request', source: 'hostinger_inbox', evidence_ref: 'uid-77' },
  ]);
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.SUPPRESSED);
});

await test('T07', 'Historical temporary bounce (451 4.4.4)', 'block TEMPORARY_DELIVERY_FAILURE', async () => {
  const db = freshDb();
  seedProspect(db, {
    prospect_id: 'prs_temp_failure',
    company_name: 'Example Temporary Failure Co',
    company_domain_norm: 'example-temporary.test',
    business_email: 'admin@example-temporary.test',
    business_email_norm: 'admin@example-temporary.test',
  });
  await importSuppressions(db, [
    {
      scope: 'email',
      email: 'admin@example-temporary.test',
      reason: 'temporary_delivery_failure',
      source: 'hostinger_bounce',
      evidence_ref: 'smtp-451-4.4.4',
      status: 'pending_reverification',
    },
  ]);
  const r = await readinessCheck(db, { prospectId: 'prs_temp_failure', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  // A temporary SMTP failure is classified separately from a permanent bounce.
  return expectBlocked(r, REASON_CODES.TEMPORARY_DELIVERY_FAILURE);
});

await test('T08', 'Hard bounce', 'block BOUNCE_HISTORY', async () => {
  const db = freshDb();
  seedProspect(db);
  await importSuppressions(db, [
    { scope: 'email', email: 'partnerships@example-ai.test', reason: 'hard_bounce', source: 'bounce_notification', evidence_ref: 'smtp-550' },
  ]);
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.BOUNCE_HISTORY);
});

await test('T09', 'Duplicate email address', 'block CONTACT_DUPLICATE', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', contact_duplicate_status='duplicate' WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.CONTACT_DUPLICATE);
});

await test('T10', 'Duplicate company outreach', 'block COMPANY_DUPLICATE', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', company_duplicate_status='duplicate' WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.COMPANY_DUPLICATE);
});

await test('T11', 'Missing lawful outreach assessment', 'block LAWFUL_BASIS_MISSING', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', lawful_outreach_basis=NULL WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.LAWFUL_BASIS_MISSING);
});

await test('T12', 'Missing personalized draft', 'block DRAFT_MISSING', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', email_draft_body=NULL WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.DRAFT_MISSING);
});

await test('T13', 'Unauthorized sending workflow', 'block WORKFLOW_NOT_AUTHORIZED', async () => {
  const db = freshDb();
  seedProspect(db);
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: 'rogue-workflow', now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.WORKFLOW_NOT_AUTHORIZED);
});

await test('T14', 'Commercial Desk send attempt', 'reservation denied', async () => {
  const db = freshDb();
  seedProspect(db);
  const r = await reserveSend(db, {
    prospectId: 'prs_test001',
    workflowId: COMMERCIAL_DESK_WORKFLOW,
    idempotencyKey: 'commercial-desk-attempt-0001',
    now: IN_WINDOW,
  });
  assert(r.reserved === false, 'Commercial Desk must never reserve a send');
  assert(r.reasons.includes(REASON_CODES.WORKFLOW_NOT_AUTHORIZED), 'expected WORKFLOW_NOT_AUTHORIZED');
  return 'reserved=false, WORKFLOW_NOT_AUTHORIZED';
});

await test('T15', 'Executive Report send attempt', 'reservation denied', async () => {
  const db = freshDb();
  seedProspect(db);
  const r = await reserveSend(db, {
    prospectId: 'prs_test001',
    workflowId: EXEC_REPORT_WORKFLOW,
    idempotencyKey: 'exec-report-attempt-0001',
    now: IN_WINDOW,
  });
  assert(r.reserved === false, 'Executive Report must never reserve a send');
  return 'reserved=false, WORKFLOW_NOT_AUTHORIZED';
});

await test('T16', 'Two simultaneous reservations', 'exactly one succeeds', async () => {
  const db = freshDb();
  seedProspect(db);
  const [a, b] = await Promise.all([
    reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: 'concurrent-aaaa-0001', now: IN_WINDOW }),
    reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: 'concurrent-bbbb-0002', now: IN_WINDOW }),
  ]);
  const wins = [a, b].filter((x) => x.reserved).length;
  assert(wins === 1, `expected exactly 1 reservation, got ${wins}`);
  return '1 of 2 reservations granted';
});

await test('T17', 'Second send within 60 minutes', 'block RATE_LIMITED_60MIN', async () => {
  const db = freshDb();
  seedProspect(db);
  const first = await reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: 'rate-first-000001', now: IN_WINDOW });
  assert(first.reserved, 'first reservation should succeed');
  assert((await recordSendOutcome(db, { outreachId: first.outreach_id, state: 'sending', now: IN_WINDOW })).ok, 'dispatch must be authorized');
  assert((await recordSendOutcome(db, { outreachId: first.outreach_id, state: 'reconciled_sent', providerRef: 'synthetic-sent-evidence', now: IN_WINDOW })).ok, 'accepted outcome must reconcile');
  const later = new Date(new Date(IN_WINDOW).getTime() + 30 * 60000).toISOString();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: later });
  return expectBlocked(r, REASON_CODES.RATE_LIMITED_60MIN);
});

await test('T18', 'Repeated idempotency key', 'block duplicate', async () => {
  const db = freshDb();
  seedProspect(db);
  const key = 'idem-repeat-000001';
  const first = await reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: key, now: IN_WINDOW });
  assert(first.reserved, 'first reservation should succeed');
  const second = await reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: key, now: IN_WINDOW });
  assert(second.reserved === false, 'replay must be refused');
  assert(second.reasons.includes(REASON_CODES.IDEMPOTENCY_REPLAY), 'expected IDEMPOTENCY_REPLAY');
  return 'reserved=false, IDEMPOTENCY_REPLAY';
});

await test('T19', 'Ambiguous provider response', 'block further sending', async () => {
  const db = freshDb();
  seedProspect(db);
  const first = await reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: 'ambiguous-000001', now: IN_WINDOW });
  assert((await recordSendOutcome(db, { outreachId: first.outreach_id, state: 'sending', now: IN_WINDOW })).ok, 'dispatch must be authorized');
  assert((await recordSendOutcome(db, { outreachId: first.outreach_id, state: 'ambiguous', errorDetail: 'synthetic provider timeout', now: IN_WINDOW })).ok, 'ambiguity must be recorded');
  const later = new Date(new Date(IN_WINDOW).getTime() + 180 * 60000).toISOString();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: later });
  return expectBlocked(r, REASON_CODES.UNRECONCILED_SEND);
});

await test('T20', 'Unreconciled reservation', 'block CONCURRENT_RESERVATION', async () => {
  const db = freshDb();
  seedProspect(db);
  await reserveSend(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: 'unreconciled-0001', now: IN_WINDOW });
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.CONCURRENT_RESERVATION);
});

await test('T21', 'Missing founder authorization', 'block FOUNDER_AUTH_MISSING', async () => {
  const db = freshDb();
  seedProspect(db);
  db.prepare(`UPDATE prospect_queue SET qualification_status='RESEARCHED', founder_authorization_status='not_authorized' WHERE prospect_id='prs_test001'`).run();
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW });
  return expectBlocked(r, REASON_CODES.FOUNDER_AUTH_MISSING);
});

await test('T22', 'Outreach after December 25 (IST)', 'block CAMPAIGN_WINDOW_CLOSED', async () => {
  const db = freshDb();
  seedProspect(db);
  const after = '2026-12-26T04:00:00.000Z'; // 09:30 IST on 26 Dec
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: after });
  assert(campaignPhase(after).phase === 'followup_only', 'phase should be followup_only');
  return expectBlocked(r, REASON_CODES.CAMPAIGN_WINDOW_CLOSED);
});

await test('T23', 'Outreach after December 31 (IST)', 'block CAMPAIGN_WINDOW_CLOSED', async () => {
  const db = freshDb();
  seedProspect(db);
  const after = '2027-01-01T04:00:00.000Z';
  const r = await readinessCheck(db, { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: after });
  assert(campaignPhase(after).phase === 'closed', 'phase should be closed');
  return expectBlocked(r, REASON_CODES.CAMPAIGN_WINDOW_CLOSED);
});

await test('T24', 'Database unavailable', 'fail closed', async () => {
  const r = await failClosed(() => readinessCheck(new BrokenD1(), { prospectId: 'prs_test001', workflowId: EMAIL_DESK_WORKFLOW, now: IN_WINDOW }));
  return expectBlocked(r, REASON_CODES.DATA_SOURCE_UNAVAILABLE);
});

await test('T25', 'External connector unavailable', 'fail closed', async () => {
  const r = await failClosed(async () => {
    throw new Error('hubspot_connector_timeout');
  });
  return expectBlocked(r, REASON_CODES.DATA_SOURCE_UNAVAILABLE);
});

await test('T26', 'Unauthorized API request', 'HTTP 401', async () => {
  const db = freshDb();
  const req = new Request('https://muffindata.online/internal/outreach/readiness-check', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-workflow-id': EMAIL_DESK_WORKFLOW },
    body: JSON.stringify({ prospect_id: 'prs_test001' }),
  });
  const res = await handleInternalRequest(req, { DB: db, INTERNAL_TOKEN_EMAIL_DESK: TOKEN });
  assert(res.status === 401, `expected 401, got ${res.status}`);
  return 'HTTP 401 unauthorized';
});

await test('T27', 'SQL injection attempt', 'rejected safely', async () => {
  const db = freshDb();
  seedProspect(db);
  const req = new Request('https://muffindata.online/internal/outreach/readiness-check', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${TOKEN}`,
      'x-workflow-id': EMAIL_DESK_WORKFLOW,
    },
    body: JSON.stringify({ prospect_id: "prs_test001'; DROP TABLE prospect_queue;--" }),
  });
  const res = await handleInternalRequest(req, { DB: db, INTERNAL_TOKEN_EMAIL_DESK: TOKEN });
  assert(res.status === 400, `expected 400, got ${res.status}`);
  const still = db.prepare(`SELECT count(*) AS c FROM prospect_queue`).first();
  assert(still.c === 1, 'prospect_queue must be intact');
  return 'HTTP 400, table intact';
});

await test('T28', 'Sensitive data exposure attempt', 'rejected', async () => {
  const db = freshDb();
  seedProspect(db);
  // Unauthenticated attempt to read the suppression register.
  const req = new Request('https://muffindata.online/internal/suppressions/screen', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'partnerships@example-ai.test' }),
  });
  const res = await handleInternalRequest(req, { DB: db, INTERNAL_TOKEN_EMAIL_DESK: TOKEN });
  assert(res.status === 401, `expected 401, got ${res.status}`);
  const body = await res.text();
  assert(!body.includes('example-ai.test'), 'no prospect data may leak in the error body');
  return 'HTTP 401, no data leaked';
});

await test('T29', 'Repeated suppression import', 'no duplicate records', async () => {
  const db = freshDb();
  const rec = { scope: 'email', email: 'dup@example-ai.test', reason: 'unsubscribe_request', source: 'hostinger_inbox', evidence_ref: 'uid-9' };
  await importSuppressions(db, [rec]);
  await importSuppressions(db, [rec]);
  await importSuppressions(db, [{ ...rec, evidence_ref: 'uid-9-reconfirmed' }]);
  const c = db.prepare(`SELECT count(*) AS c FROM email_suppressions`).first();
  assert(c.c === 1, `expected 1 suppression row, got ${c.c}`);
  return '1 row after 3 imports';
});

await test('T30', 'Existing website form regression', 'pass', async () => {
  const db = freshDb();
  db.prepare(`INSERT INTO submissions (id, kind, email, payload) VALUES ('s1','contact','a@b.test','{}')`).run();
  const r = db.prepare(`SELECT count(*) AS c FROM submissions`).first();
  assert(r.c === 1, 'submissions must remain readable after migration');
  return 'submissions table intact';
});

await test('T31', 'Existing CRM mapping regression', 'pass', async () => {
  const db = freshDb();
  db.prepare(`INSERT INTO crm_lead_links (email, hubspot_contact_id, classification) VALUES ('lead@b.test','hs-1','genuine')`).run();
  const r = db.prepare(`SELECT hubspot_contact_id FROM crm_lead_links WHERE email='lead@b.test'`).first();
  assert(r.hubspot_contact_id === 'hs-1', 'crm_lead_links must remain intact');
  return 'crm_lead_links intact';
});

await test('T32', 'Database migration rollback', 'pass', async () => {
  const db = freshDb();
  db.prepare(`INSERT INTO submissions (id, kind, email, payload) VALUES ('s1','contact','a@b.test','{}')`).run();
  db.exec(ROLLBACK);
  const tables = db
    .prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`)
    .all()
    .results.map((r) => r.name);
  assert(!tables.includes('prospect_queue'), 'prospect_queue should be dropped');
  assert(!tables.includes('email_suppressions'), 'email_suppressions should be dropped');
  assert(tables.includes('submissions'), 'submissions must survive rollback');
  const r = db.prepare(`SELECT count(*) AS c FROM submissions`).first();
  assert(r.c === 1, 'submissions data must survive rollback');
  return 'governance tables dropped, production tables intact';
});

await test('T33', 'ELIGIBLE gate enforced at database level', 'insert rejected', async () => {
  const db = freshDb();
  let rejected = false;
  try {
    seedProspect(db, { contact_source_url: null });
  } catch (err) {
    rejected = /eligible_gate_incomplete_evidence/.test(String(err.message));
  }
  assert(rejected, 'database trigger must reject an incomplete ELIGIBLE row');
  return 'trigger aborted incomplete ELIGIBLE insert';
});

await test('T34', 'Suppression cannot be silently released', 'update rejected', async () => {
  const db = freshDb();
  await importSuppressions(db, [
    { scope: 'email', email: 'optout@example-ai.test', reason: 'explicit_opt_out', source: 'hostinger_inbox', evidence_ref: 'uid-5' },
  ]);
  let rejected = false;
  try {
    db.prepare(`UPDATE email_suppressions SET status='released' WHERE email_norm='optout@example-ai.test'`).run();
  } catch (err) {
    rejected = /suppression_release_requires_documented_authorization/.test(String(err.message));
  }
  assert(rejected, 'explicit opt-out must not be releasable without authorization');
  return 'release without authorization aborted';
});

await test('T35', 'Audit log is append-only', 'update rejected', async () => {
  const db = freshDb();
  db.prepare(
    `INSERT INTO outreach_audit_log (audit_id, actor, action, outcome) VALUES ('aud_1','test','x','info')`
  ).run();
  let rejected = false;
  try {
    db.prepare(`UPDATE outreach_audit_log SET outcome='allowed' WHERE audit_id='aud_1'`).run();
  } catch (err) {
    rejected = /append_only/.test(String(err.message));
  }
  assert(rejected, 'audit log must be immutable');
  return 'audit update aborted';
});

await test('T36', 'Normalisation helpers', 'correct output', async () => {
  assert(normalizeEmail('  Sales@example-normalize.test ') === 'sales@example-normalize.test', 'email normalisation');
  assert(normalizeDomain('https://www.example-domain.test/contact') === 'example-domain.test', 'domain normalisation');
  assert(normalizeEmail('not-an-email') === null, 'invalid email rejected');
  return 'email + domain normalisation correct';
});

await test('T37', 'Commercial Desk token cannot reserve', 'HTTP 403, ledger empty', async () => {
  const db = freshDb();
  seedProspect(db);
  const req = new Request('https://muffindata.online/internal/outreach/reserve', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${TOKEN_COMMERCIAL}`,
      'x-workflow-id': COMMERCIAL_DESK_WORKFLOW,
    },
    body: JSON.stringify({ prospect_id: 'prs_test001', idempotency_key: 'commercial-token-0001' }),
  });
  const res = await handleInternalRequest(req, {
    DB: db,
    INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
    INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL,
    INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
  });
  assert(res.status === 403, `expected 403, got ${res.status}`);
  const n = db.prepare(`SELECT count(*) AS c FROM outreach_ledger`).first();
  assert(n.c === 0, 'Commercial Desk must not create a reservation');
  return 'HTTP 403, ledger empty';
});

await test('T38', 'X-Workflow-Id cannot elevate identity', 'HTTP 403', async () => {
  const db = freshDb();
  seedProspect(db);
  const req = new Request('https://muffindata.online/internal/outreach/reserve', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${TOKEN_COMMERCIAL}`,
      'x-workflow-id': EMAIL_DESK_WORKFLOW,
    },
    body: JSON.stringify({ prospect_id: 'prs_test001', idempotency_key: 'spoof-header-0001' }),
  });
  const res = await handleInternalRequest(req, {
    DB: db,
    INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
    INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL,
    INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
  });
  assert(res.status === 403, `expected 403, got ${res.status}`);
  const n = db.prepare(`SELECT count(*) AS c FROM outreach_ledger`).first();
  assert(n.c === 0, 'header spoofing must not create a reservation');
  return 'HTTP 403, identity not elevated';
});

await test('T39', 'Commercial Desk cannot import suppressions', 'HTTP 403, nothing written', async () => {
  const db = freshDb();
  const req = new Request('https://muffindata.online/internal/suppressions/import', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${TOKEN_COMMERCIAL}`,
      'x-workflow-id': COMMERCIAL_DESK_WORKFLOW,
    },
    body: JSON.stringify({
      records: [
        { scope: 'email', email: 'blocked@example-ai.test', reason: 'explicit_opt_out', source: 'hostinger_inbox', evidence_ref: 'uid-1' },
      ],
    }),
  });
  const res = await handleInternalRequest(req, {
    DB: db,
    INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
    INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL,
    INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
  });
  assert(res.status === 403, `expected 403, got ${res.status}`);
  const c = db.prepare(`SELECT count(*) AS c FROM email_suppressions`).first();
  assert(c.c === 0, 'Commercial Desk must not write suppression records');
  return 'HTTP 403, no suppression written';
});

await test('T40', 'Read-only endpoints leave business data untouched', 'business tables unchanged', async () => {
  const db = freshDb();
  seedProspect(db);
  const env = {
    DB: db,
    INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
    INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL,
    INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
  };
  const snapshot = () => ({
    prospects: db.prepare(`SELECT count(*) AS c FROM prospect_queue`).first().c,
    suppressions: db.prepare(`SELECT count(*) AS c FROM email_suppressions`).first().c,
    ledger: db.prepare(`SELECT count(*) AS c FROM outreach_ledger`).first().c,
    gate: db.prepare(`SELECT last_send_at FROM outreach_send_gate WHERE gate_id = 1`).first().last_send_at,
  });
  const before = snapshot();

  // Executive Report is strictly read-only.
  const r1 = await handleInternalRequest(
    new Request('https://muffindata.online/internal/outreach/readiness-check', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${TOKEN_EXEC}`,
        'x-workflow-id': EXEC_REPORT_WORKFLOW,
      },
      body: JSON.stringify({ prospect_id: 'prs_test001' }),
    }),
    env,
    () => IN_WINDOW
  );
  assert(r1.status === 200, `readiness-check expected 200, got ${r1.status}`);

  const r2 = await handleInternalRequest(
    new Request('https://muffindata.online/internal/outreach/status', {
      method: 'GET',
      headers: { authorization: `Bearer ${TOKEN_EXEC}`, 'x-workflow-id': EXEC_REPORT_WORKFLOW },
    }),
    env
  );
  assert(r2.status === 200, `status expected 200, got ${r2.status}`);

  const after = snapshot();
  assert(
    JSON.stringify(before) === JSON.stringify(after),
    `business tables changed: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`
  );

  // Telemetry may grow — that is audit, not business data.
  const audit = db.prepare(`SELECT count(*) AS c FROM outreach_audit_log`).first().c;
  assert(audit >= 1, 'readiness-check should have written an audit telemetry row');
  return 'business tables unchanged; audit telemetry written';
});

await test('T41', 'Ledger ownership cannot be forged', 'CHECK blocks forge; unknown id 404', async () => {
  const db = freshDb();
  seedProspect(db);
  const first = await reserveSend(db, {
    prospectId: 'prs_test001',
    workflowId: EMAIL_DESK_WORKFLOW,
    idempotencyKey: 'ownership-check-0001',
    now: IN_WINDOW,
  });
  assert(first.reserved, 'reservation should succeed');

  // 1. The database CHECK makes a non-Email-Desk ledger row impossible.
  let forged = false;
  try {
    db.prepare(
      `UPDATE outreach_ledger SET sending_workflow = 'muffin-data-commercial-desk' WHERE outreach_id = ?1`
    )
      .bind(first.outreach_id)
      .run();
  } catch (err) {
    forged = /CHECK|constraint/i.test(String(err.message));
  }
  assert(forged, 'database must reject a non-Email-Desk sending_workflow');

  // 2. An unknown outreach_id is a 404, never a silent success.
  const req = new Request('https://muffindata.online/internal/outreach/outcome', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer synthetic-operator-token',
    },
    body: JSON.stringify({ outreach_id: 'out_does_not_exist', state: 'reconciled_sent' }),
  });
  const res = await handleInternalRequest(req, {
    DB: db,
    INTERNAL_TOKEN_OUTREACH_OPERATOR: 'synthetic-operator-token',
    INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
    INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL,
    INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
  });
  assert(res.status === 404, `expected 404, got ${res.status}`);
  return 'forge rejected by CHECK; unknown id 404';
});

const secondProspect = {
  prospect_id: 'prs_test002', company_domain_norm: 'example-next.test',
  business_email: 'contact@example-next.test', business_email_norm: 'contact@example-next.test',
};
const reservation = (db, key, now = IN_WINDOW, prospectId = 'prs_test001') =>
  reserveSend(db, { prospectId, workflowId: EMAIL_DESK_WORKFLOW, idempotencyKey: key, now });
const outcome = (db, id, state, now = IN_WINDOW, providerRef) =>
  recordSendOutcome(db, { outreachId: id, state, now, providerRef });
const apiEnv = (db) => ({
  DB: db, INTERNAL_TOKEN_EMAIL_DESK: TOKEN,
  INTERNAL_TOKEN_COMMERCIAL_DESK: TOKEN_COMMERCIAL, INTERNAL_TOKEN_EXEC_REPORT: TOKEN_EXEC,
});
const api = (env, path, { token = TOKEN, body, now = IN_WINDOW, identity } = {}) =>
  handleInternalRequest(new Request('https://www.example.test/internal/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { authorization: 'Bearer ' + token, ...(identity ? { 'x-workflow-id': identity } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), env, () => now);

await test('T42', 'Server clock controls writes', 'caller time cannot reopen campaign', async () => {
  const db = freshDb();
  seedProspect(db);
  db.exec("UPDATE crm_evidence_checkpoint SET verified_at = '2026-12-25T17:30:00.000Z'");
  const response = await api(apiEnv(db), 'outreach/reserve', {
    now: '2026-12-25T18:30:00.000Z',
    body: { prospect_id: 'prs_test001', idempotency_key: 'clock-server-01', now: IN_WINDOW },
  });
  assert(response.status === 409, 'server cutoff must block');
  assert((await response.json()).reasons.includes(REASON_CODES.CAMPAIGN_WINDOW_CLOSED), 'wrong denial');
  assert(!campaignPhase('2026-12-07T16:16:59.999Z').coldOutreachAllowed, 'preauthorization');
  assert(CAMPAIGN.launchAuthorizedAt === '2026-12-07T16:17:00.000Z', 'founder launch authorization timestamp');
  assert(!campaignPhase(CAMPAIGN.launchAuthorizedAt).inboundReplyAllowed, 'launch authorization alone cannot send');
  assert(!campaignPhase('2026-12-08T17:41:59.999Z').coldOutreachAllowed, 'before automated sending authorization');
  assert(CAMPAIGN.automatedSendingAuthorizedAt === '2026-12-08T17:42:00.000Z', 'founder automated sending authorization timestamp');
  const authorized = campaignPhase(CAMPAIGN.automatedSendingAuthorizedAt);
  assert(authorized.coldOutreachAllowed && authorized.inboundReplyAllowed, 'automated sending authorization boundary');
  assert(campaignPhase('2026-12-25T18:29:59.999Z').coldOutreachAllowed, 'last instant in IST');
  assert(!campaignPhase('2026-12-25T18:30:00.000Z').inboundReplyAllowed, 'monitoring phase cannot send replies');
  assert(!campaignPhase('invalid').inboundReplyAllowed, 'invalid timestamps fail closed');
  assert(!campaignPhase('2026-12-31T18:30:00.000Z').coldOutreachAllowed, 'hard stop in IST');
  return 'server clock and all IST boundaries enforced';
});

await test('T43', 'Suppression added after reservation', 'pre-send transition blocked', async () => {
  const db = freshDb();
  const p = seedProspect(db);
  const r = await reservation(db, 'suppression-before-send');
  assert(r.reserved, 'reservation expected');
  await importSuppressions(db, [{ scope: 'email', email: p.business_email, reason: 'explicit_opt_out' }]);
  const blocked = await outcome(db, r.outreach_id, 'sending');
  assert(!blocked.ok && blocked.blocking_reasons.includes(REASON_CODES.SUPPRESSED), 'opt-out must block dispatch');
  assert(db.prepare('SELECT state FROM outreach_ledger').first().state === 'reserved', 'state changed');
  return 'new opt-out blocked transition; reservation stayed closed to other sends';
});

await test('T44', 'Expired reservation and ambiguous outcome', 'no automatic reopening', async () => {
  const db = freshDb();
  seedProspect(db);
  seedProspect(db, secondProspect);
  const r = await reservation(db, 'expired-original');
  const later = '2026-12-10T07:05:00.000Z';
  assert(!(await outcome(db, r.outreach_id, 'sending', later)).ok, 'expired lease dispatched');
  assert((await outcome(db, r.outreach_id, 'expired', later)).ok, 'could not record expiry');
  assert(!(await reservation(db, 'expired-other', later, 'prs_test002')).reserved, 'expiry reopened global lock');
  assert(!(await outcome(db, r.outreach_id, 'reconciled_not_sent', later)).ok, 'missing evidence released gate');
  assert((await outcome(db, r.outreach_id, 'reconciled_not_sent', later, 'synthetic-no-send')).ok, 'explicit reconciliation failed');
  assert((await reservation(db, 'expired-cleared', later, 'prs_test002')).reserved, 'verified no-send did not clear lock');
  return 'expiry and missing evidence blocked until explicit reconciliation';
});

await test('T45', 'Lost provider response after acceptance', 'persisted sending state blocks retry', async () => {
  const db = freshDb();
  seedProspect(db);
  seedProspect(db, secondProspect);
  const r = await reservation(db, 'crash-synthetic-001');
  assert(r.reserved && (await outcome(db, r.outreach_id, 'sending')).ok, 'pre-send claim failed');
  // The fake provider accepts once. Its result is deliberately discarded before recording it.
  const fakeProvider = () => ({ accepted: true, reference: 'synthetic-accepted-001' });
  assert(fakeProvider().accepted, 'fixture did not accept');
  const at = '2026-12-10T07:10:00.000Z';
  const restart = await api(apiEnv(db), 'outreach/reserve', {
    now: at, body: { prospect_id: 'prs_test002', idempotency_key: 'crash-retry-002' },
  });
  assert(restart.status === 409, 'new request reserved after unknown provider outcome');
  assert(!(await outcome(db, r.outreach_id, 'sending', at)).ok, 'old claim could be replayed');
  assert((await outcome(db, r.outreach_id, 'reconciled_sent', at, 'synthetic-accepted-001')).ok, 'verified acceptance did not reconcile');
  assert(!(await outcome(db, r.outreach_id, 'reconciled_not_sent', at, 'incorrect-correction')).ok, 'confirmed send could be reversed');
  return 'simulated crash recovered from persisted ledger without a second provider call';
});

await test('T46', 'Rolling hour across prospects and send delay', 'exact hour measured from provider acceptance', async () => {
  const db = freshDb();
  seedProspect(db);
  seedProspect(db, secondProspect);
  const r = await reservation(db, 'rolling-first-001');
  assert((await outcome(db, r.outreach_id, 'sending', '2026-12-10T06:10:00.000Z')).ok, 'send claim');
  assert((await outcome(db, r.outreach_id, 'accepted', '2026-12-10T06:11:00.000Z', 'mock-provider-001')).ok, 'acceptance');
  assert((await outcome(db, r.outreach_id, 'reconciled_sent', '2026-12-10T06:11:00.000Z', 'mock-provider-001')).ok, 'reconciliation');
  assert(!(await reservation(db, 'rolling-second-01', '2026-12-10T07:10:59.999Z', 'prs_test002')).reserved, 'admitted too early');
  assert((await reservation(db, 'rolling-second-02', '2026-12-10T07:11:00.000Z', 'prs_test002')).reserved, 'exact 60 minute boundary rejected');
  return 'global lock blocks before boundary and opens at 60 minutes';
});

await test('T47', 'Concurrent reservations for different prospects', 'one ledger row and one gate owner', async () => {
  const db = freshDb();
  seedProspect(db);
  seedProspect(db, secondProspect);
  const results = await Promise.all([
    reservation(db, 'global-concurrent-a'),
    reservation(db, 'global-concurrent-b', IN_WINDOW, 'prs_test002'),
  ]);
  assert(results.filter(result => result.reserved).length === 1, 'global lock allowed two reservations');
  const records = db.prepare('SELECT outreach_id FROM outreach_ledger').all().results;
  const gate = db.prepare('SELECT last_outreach_id FROM outreach_send_gate').first();
  assert(records.length === 1 && records[0].outreach_id === gate.last_outreach_id, 'ledger and gate disagree');
  return 'one committed reservation across two prospects';
});

await test('T48', 'All unauthorized role and write combinations', 'no business mutation for either read-only role', async () => {
  const db = freshDb();
  seedProspect(db);
  const env = apiEnv(db);
  for (const token of [TOKEN_COMMERCIAL, TOKEN_EXEC]) {
    for (const path of ['outreach/reserve', 'outreach/outcome', 'suppressions/import']) {
      assert((await api(env, path, { token, body: {} })).status === 403, 'read-only workflow reached a write route');
    }
    assert((await api(env, 'outreach/status', { token })).status === 200, 'read-only status unavailable');
  }
  assert((await api({ ...env, INTERNAL_TOKEN_EXEC_REPORT: TOKEN }, 'outreach/status')).status === 401, 'ambiguous configuration accepted');
  assert(db.prepare('SELECT count(*) AS count FROM outreach_ledger').first().count === 0, 'ledger changed');
  assert(db.prepare('SELECT count(*) AS count FROM email_suppressions').first().count === 0, 'suppression changed');
  return 'all six denied and duplicate credentials rejected';
});

await test('T49', 'No D1 or CRM dependency', 'denial with no internal error details', async () => {
  const db = freshDb();
  seedProspect(db);
  db.exec('DROP TABLE crm_lead_links');
  for (const dependency of [db, new BrokenD1(), undefined]) {
    const response = await api(apiEnv(dependency), 'outreach/reserve', {
      body: { prospect_id: 'prs_test001', idempotency_key: 'dependency-unavailable' },
    });
    assert(response.status === 503, 'missing dependency did not fail closed');
    const payload = await response.json();
    assert(payload.blocking_reasons.includes(REASON_CODES.DATA_SOURCE_UNAVAILABLE), 'wrong reason');
    assert(!JSON.stringify(payload).includes('crm_lead_links'), 'database details leaked');
  }
  return 'missing CRM, failed D1, and absent D1 each returned sanitized 503';
});

await test('T50', 'Concurrent per-route API rate limiter', 'exactly 30 requests through', async () => {
  const env = apiEnv(freshDb());
  const results = await Promise.all(Array.from({ length: 45 }, () => api(env, 'outreach/status')));
  assert(results.filter(r => r.status === 200).length === 30, 'incorrect successful request count');
  assert(results.filter(r => r.status === 429).length === 15, 'incorrect rate-limited count');
  return '30 allowed, 15 rate-limited';
});

await test('T51', 'New opt-out after documented release', 'new suppression reactivates', async () => {
  const db = freshDb();
  const p = seedProspect(db);
  const entry = { scope: 'email', email: p.business_email, reason: 'explicit_opt_out' };
  await importSuppressions(db, [entry]);
  db.exec("UPDATE email_suppressions SET status = 'released', release_authorized_by = 'fixture', release_evidence_ref = 'fixture'");
  await importSuppressions(db, [entry]);
  assert((await screenSuppression(db, p.business_email, p.company_domain_norm)).blocked, 'new opt-out ignored');
  return 'reimport reactivated suppression';
});

await test('T52', 'Dispatch authorization is single use', 'second concurrent claim fails', async () => {
  const db = freshDb();
  seedProspect(db);
  const r = await reservation(db, 'single-use-dispatch');
  const results = await Promise.all([outcome(db, r.outreach_id, 'sending'), outcome(db, r.outreach_id, 'sending')]);
  assert(results.filter(result => result.ok).length === 1, 'same reservation was authorized twice');
  return 'exactly one pre-send claim succeeded; no sender invoked';
});

await test('T53', 'Suppression changes at the database write boundary', 'atomic dispatch check blocks stale readiness', async () => {
  const db = freshDb();
  const p = seedProspect(db);
  const r = await reservation(db, 'atomic-opt-out-test');
  assert(r.reserved, 'reservation expected');
  const prepare = db.prepare.bind(db);
  db.prepare = (sql) => {
    if (sql.includes('UPDATE outreach_ledger SET state')) {
      prepare("INSERT INTO email_suppressions (suppression_id, email_norm, suppression_key, scope, reason, source) VALUES ('fixture_race', ?1, ?1, 'email', 'explicit_opt_out', 'fixture')")
        .bind(p.business_email_norm).run();
    }
    return prepare(sql);
  };
  assert(!(await outcome(db, r.outreach_id, 'sending')).ok, 'stale readiness authorized dispatch');
  assert(prepare('SELECT state FROM outreach_ledger').first().state === 'reserved', 'state changed');
  return 'an opt-out committed immediately before the write blocked dispatch';
});

await test('T54', 'Internal request size uses bytes', 'oversize UTF-8 body denied before mutation', async () => {
  const db = freshDb();
  const request = new Request('https://www.example.test/internal/suppressions/import', {
    method: 'POST', headers: { authorization: 'Bearer ' + TOKEN },
    body: JSON.stringify({ records: [], note: '€'.repeat(23000) }),
  });
  assert((await handleInternalRequest(request, apiEnv(db), () => IN_WINDOW)).status === 413, 'oversize body accepted');
  assert(db.prepare('SELECT count(*) AS count FROM email_suppressions').first().count === 0, 'business table changed');
  return 'oversize UTF-8 request returned 413 without a suppression write';
});

await test('T55', 'Failed suppression batch is rolled back', 'no partial insert', async () => {
  const db = freshDb();
  let rejected = false;
  try {
    await importSuppressions(db, [
      { scope: 'email', email: 'one@example.test', reason: 'explicit_opt_out' },
      { scope: 'email', email: 'two@example.test', reason: 'invalid_fixture_reason' },
    ]);
  } catch {
    rejected = true;
  }
  assert(rejected, 'invalid suppression batch was accepted');
  assert(db.prepare('SELECT count(*) AS count FROM email_suppressions').first().count === 0, 'partial write');
  return 'the SQLite shim rolled back both inserts, matching D1 batch semantics';
});

/* ================================================================== */
/* Report                                                             */
/* ================================================================== */
const pass = results.filter((r) => r.status === 'PASS').length;
const fail = results.length - pass;

const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log('\nMuffin Data — outreach governance test suite\n');
console.log(pad('ID', 6) + pad('STATUS', 8) + pad('TEST', 61) + 'ACTUAL');
console.log('-'.repeat(120));
for (const r of results) {
  console.log(pad(r.id, 6) + pad(r.status, 8) + pad(r.description, 61) + r.actual);
}
console.log('-'.repeat(120));
console.log(`\nTOTAL ${results.length}   PASS ${pass}   FAIL ${fail}`);
console.log('Real emails sent during testing: 0\n');
process.exit(fail === 0 ? 0 : 1);
