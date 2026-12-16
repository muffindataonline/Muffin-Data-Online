import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { canonicalSchema, compareSchema, schemaQuery } from "../scripts/compare-d1-schema-0005-0006.mjs";
import { planGovernanceRepair } from "../repairs/plan-governance-schema-repair.mjs";
import { createRequire } from "node:module";
import { createHash, createHmac, generateKeyPairSync, sign } from "node:crypto";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, test } from "node:test";
import { unstable_splitSqlQuery } from "wrangler";
import { base, fixtures } from "./submission-fixtures.js";
import { CRM_SNAPSHOT_SQL } from "../worker/outreach-governance.js";
import { mailboxWindowOpen } from "../worker/hostinger-mail.js";
import { verifyHubSpotPortal } from "../worker/hostinger-intake.js";
import { prepareReply } from "../ops/replies.mjs";
import { checkStagingEmailDesk } from "../scripts/ci/check-staging-email-desk.mjs";
import { probeClient } from "../scripts/ci/access-probe.mjs";

const require = createRequire(import.meta.url);
const requireWrangler = createRequire(require.resolve("wrangler"));
const { Miniflare, convertV4MiniflareOptions } = requireWrangler("miniflare");
const { build } = requireWrangler("esbuild");
const origin = "https://www.muffindata.online";
const stagingOrigin = "https://staging.muffindata.online";
const baseMigrations = ["0001_init.sql", "0002_contact.sql", "0003_quotes.sql", "0004_submissions.sql"];
const governanceMigration = "0005_outreach_governance.sql";
const deliveryMigration = "0006_transactional_email_delivery.sql";
const hostingerMigration = "0007_hostinger_mail_intake.sql";
const replyMigration = "0008_hostinger_thread_replies.sql";
const replyGateMigration = "0009_hostinger_reply_gate_release.sql";
const privateApprovalMigration = "0010_private_dispatch_approvals.sql";
const privateKey = "cd".repeat(32);
const sourceMessageId = "<original@example.test>";
let inboundStop = false;
const sourceHash = "c".repeat(64);
const webhookBearer = "synthetic-hostinger-bearer";
const hostingerBase = "https://api.mail.hostinger.com/api/v1";
const mailbox = "synthetic-mailbox";
const cwd = fileURLToPath(new URL("../", import.meta.url));
const clock = "2026-12-10T06:00:00.000Z";
const emailToken = "synthetic-email-test-token";
const readToken = "synthetic-read-test-token";
const execToken = "synthetic-exec-test-token";
const operatorToken = "synthetic-operator-test-token";
const transportProof = "synthetic-transport-proof-1234567890";
const issuer = "https://synthetic-access.cloudflareaccess.com";
const audience = "synthetic-workflow-audience";
const stagingKey = "ab".repeat(32);
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const testJwk = { ...keys.publicKey.export({ format: "jwk" }), kid: "synthetic-jwk", alg: "RS256" };
const crmSchema = `CREATE TABLE crm_lead_links (email TEXT PRIMARY KEY COLLATE NOCASE,
  hubspot_contact_id TEXT NOT NULL UNIQUE, submission_id TEXT, inbox_uid INTEGER,
  classification TEXT NOT NULL, verified_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`;
const webhookKey = Buffer.alloc(32, 7);
let runtime;
let db;
let restore;
let notifications;
let dispatches;
let transportStatus;
let pauseTransport;
let rejectNotifications;
let certRequests = 0;
let providerSends;
let sentWindow;
let inboxRequests;
let sentProof;
let crmContact;
let portalId;
let contactReads;
let replyEvidence;

async function applySql(sql, target = db) {
  await target.batch(unstable_splitSqlQuery(sql).map((statement) => target.prepare(statement)));
}

const readSql = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
async function applyMigration(name, target = db) {
  await applySql(await readSql("migrations/" + name), target);
  await target.prepare("INSERT INTO d1_migrations(name) VALUES (?1)").bind(name).run();
}

async function attestCrm(at = clock) {
  const snapshot = await db.prepare(CRM_SNAPSHOT_SQL).first("snapshot");
  await db.prepare(`INSERT OR REPLACE INTO crm_evidence_checkpoint VALUES (1, ?1, ?2, 'synthetic-checkpoint')`)
    .bind(at, createHash("sha256").update(snapshot).digest("hex")).run();
}

before(async () => {
  const bundled = await build({
    absWorkingDir: cwd,
    stdin: {
      resolveDir: cwd, loader: "js",
      contents: `
        export { ProbeNonces } from './worker/probe-nonces.js';
        import { runReply, authorizePost } from './worker/controlled-reply.js';
        import worker from './worker/index.js';
        import { dispatchOutreach, handleInternalRequest } from './worker/internal-routes.js';
        import { createTransport } from './worker/outreach-transport.js';
        import { runApprovedDispatch } from './worker/private-dispatch-queue.js';
        import scheduler from './worker/outreach-scheduler.js';
        const adapter = createTransport();
        export default {
          async fetch(request, env) {
            const path = new URL(request.url).pathname;
            if (path === '/synthetic-written-once') {
              const { target, key, sending = 'false', appEnv = 'production' } = await request.json();
              const result = await runApprovedDispatch({ ...env, APP_ENV: appEnv, PRIVATE_DISPATCH_ENABLED: 'false',
                PRIVATE_DISPATCH_MODE: 'disabled', OUTREACH_SENDING_ENABLED: sending,
                WRITTEN_REPLY_ONCE_TARGET: JSON.stringify(target) }, key, dispatchOutreach, () => '${clock}');
              return Response.json({ result });
            }
            if (path === '/controlled-fixture') {
              const { id, rollback } = await request.json();
              const flags = { ...env, PRIVATE_DISPATCH_MODE: 'controlled_reply', PRIVATE_REPLY_ID: id,
                PRIVATE_DISPATCH_ENABLED: rollback ? 'false' : 'true' };
              const now = () => '${clock}';
              flags.OUTREACH_TRANSPORT = { async fetch(req) {
                if (new URL(req.url).pathname === '/send-window') return env.OUTREACH_TRANSPORT.fetch(req);
                const msg = await req.clone().json();
                const claim = (data, key = flags.OUTREACH_TRANSPORT_KEY) => authorizePost(flags, key, data, now);
                if (await claim(msg, 'incorrect') || await claim({ ...msg, to: 'different@example.test' }) ||
                    await claim({ ...msg, text: msg.text + ' unexpected' })) throw Error('bad authorization');
                const claims = await Promise.all([claim(msg), claim(msg)]);
                if (claims.filter(Boolean).length !== 1) throw Error('bad claim count');
                return env.OUTREACH_TRANSPORT.fetch(req);
              }};
              return Response.json(await runReply(flags, now));
            }
            if (path === '/synthetic-scheduler') {
              const options = await request.json();
              let result = 'not_called';
              const active = options.enabled !== false ? 'true' : 'false';
              await scheduler.scheduled(null, { PRIVATE_DISPATCH_ENABLED: active, PRIVATE_DISPATCH_KEY: options.key,
                GOVERNANCE_DISPATCH: { async run(key) {
                  result = await runApprovedDispatch({ ...env, PRIVATE_DISPATCH_ENABLED: options.governanceDisabled ? 'false' : 'true',
                    APP_ENV: options.env ?? env.APP_ENV, PRIVATE_DISPATCH_MODE: options.mode ?? 'commercial',
                    OUTREACH_SENDING_ENABLED: options.sending ?? env.OUTREACH_SENDING_ENABLED,
                    PRIVATE_DISPATCH_TEST_RECIPIENT: options.recipient,
                    PRIVATE_DISPATCH_TEST_MESSAGE_DIGEST: options.digest }, key, dispatchOutreach, () => options.now ?? '${clock}');
                  return 'tested';
                } } });
              return Response.json({ result });
            }
            if (path === '/synthetic-scheduler-http') return scheduler.fetch();
            if (path === '/synthetic-cold-claim') {
              const { id, draft } = await request.json();
              return dispatchOutreach(env.DB, env, id, () => '${clock}', draft);
            }
            if (path === '/synthetic-adapter/send') {
              return adapter.fetch(new Request('https://outreach-transport.internal/send', request), env);
            }
            if (request.headers.get('x-test-governance-core') === '1' && path.startsWith('/internal/')) {
              const testEnv = request.headers.has('x-test-written-sha') ? {
                ...env, OUTREACH_SENDING_ENABLED: request.headers.get('x-test-written-sending') ?? 'false',
                PRIVATE_DISPATCH_ENABLED: 'false',
                WRITTEN_REPLY_REVIEW_MESSAGE_DIGEST: request.headers.get('x-test-written-digest'),
                WRITTEN_REPLY_REVIEW_DRAFT_SHA256: request.headers.get('x-test-written-sha'),
              } : request.headers.has('x-test-internal-digest') ? {
                ...env, OUTREACH_SENDING_ENABLED: 'false', PRIVATE_DISPATCH_MODE: 'internal_test',
                PRIVATE_DISPATCH_TEST_RECIPIENT: 'sender@example.test',
                PRIVATE_DISPATCH_TEST_MESSAGE_DIGEST: request.headers.get('x-test-internal-digest'),
              } : env;
              return handleInternalRequest(request, testEnv, () => '${clock}');
            }
            if (env.DB && path.startsWith('/api/submissions/') && request.headers.has('x-test-db-down')) {
              return worker.fetch(request, { ...env, DB: undefined });
            }
            if (new URL(request.url).hostname === 'staging.muffindata.online') {
              return worker.fetch(request, { ...env, APP_ENV: 'staging', DB: undefined,
                NONPROD_PROBE_OBJECT_ID: env.PROBE_NONCES.idFromName('muffin-probes:staging').toString() });
            }
            return worker.fetch(request, env);
          },
        };`,
    },
    bundle: true, format: "esm", write: false, external: ["cloudflare:sockets", "cloudflare:workers"],
  });
  runtime = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: bundled.outputFiles[0].text,
    compatibilityDate: "2025-09-01",
    d1Databases: { DB: "synthetic-test-db", RESTORE: "synthetic-restore-db" },
    durableObjects: { PROBE_NONCES: { className: "ProbeNonces", useSQLite: true } },
    bindings: {
      PROBE_ENV: "staging",
      APP_ENV: "production", RESEND_API_KEY: "test-only-value",
      MAIL_FROM: "sender@example.test", MAIL_TO: "team@example.test",
      OUTREACH_GOVERNANCE_ENABLED: "true", OUTREACH_SENDING_ENABLED: "true",
      INTERNAL_TOKEN_EMAIL_DESK: emailToken, INTERNAL_TOKEN_COMMERCIAL_DESK: readToken,
      INTERNAL_TOKEN_EXEC_REPORT: execToken, INTERNAL_TOKEN_OUTREACH_OPERATOR: operatorToken,
      RESEND_DELIVERY_TRACKING_ENABLED: "true", RESEND_WEBHOOK_SECRET: "whsec_" + webhookKey.toString("base64"),
      OUTREACH_ADAPTER_ENABLED: "true", OUTREACH_TRANSPORT_KEY: transportProof,
      OUTREACH_ADAPTER_ENV: "production",
      HOSTINGER_AGENTIC_MAIL_API_TOKEN: "synthetic-provider-token", HOSTINGER_MAILBOX_RESOURCE_ID: mailbox,
      HOSTINGER_INBOUND_ENABLED: "true", HOSTINGER_WEBHOOK_SECRET: webhookBearer,
      HUBSPOT_INBOX_READ_TOKEN: "synthetic-crm-read-token",
      OUTREACH_ACCESS_ISSUER: issuer, OUTREACH_ACCESS_AUDIENCE: audience,
      OUTREACH_ACCESS_EMAIL_DESK: "synthetic-email-principal",
      OUTREACH_ACCESS_COMMERCIAL_DESK: "synthetic-commercial-principal",
      OUTREACH_ACCESS_EXEC_REPORT: "synthetic-report-principal",
      NONPROD_ACCESS_ISSUER: issuer, NONPROD_ACCESS_AUDIENCE: audience,
      NONPROD_PROBE_CLIENT_ID: "a".repeat(32) + ".access", NONPROD_PROBE_KEY: "bc".repeat(32),
      NONPROD_PROBE_AUDIENCE: "b".repeat(64),
      NONPROD_ACCESS_EMAILS: "synthetic-operator@example.test",
      OUTREACH_STAGING_SIGNING_KEY: stagingKey,
      PRIVATE_DISPATCH_KEY: privateKey,
    },
    outboundService: async (request) => {
      if (request.url === issuer + "/cdn-cgi/access/certs") {
        certRequests++;
        return Response.json({ keys: [testJwk] });
      }
      if (request.url.startsWith(hostingerBase + "/")) {
        assert.equal(request.headers.get("authorization"), "Bearer synthetic-provider-token");
        if (request.url === hostingerBase + "/me") {
          return Response.json({ data: { mailboxes: [{ address: "hello@muffindata.online", resourceId: mailbox }] } });
        }
        if (request.url === hostingerBase + "/mailboxes/" + mailbox + "/folders/INBOX.Sent/messages?page=1&perPage=1&sort=-date") {
          return Response.json(sentWindow);
        }
        assert.equal(request.url, hostingerBase + "/mailboxes/" + mailbox + "/send");
        assert.equal(request.method, "POST");
        providerSends.push(await request.json());
        return new Response(null, { status: 204 });
      }
      if (request.url.startsWith("https://api.hubapi.com/")) {
        assert.equal(request.method, "GET");
        assert.equal(request.headers.get("authorization"), "Bearer synthetic-crm-read-token");
        if (request.url === "https://api.hubapi.com/account-info/v3/details") return Response.json({ portalId });
        assert.equal(request.url, "https://api.hubapi.com/crm/v3/objects/contacts/123?properties=email");
        contactReads++;
        return crmContact ? Response.json(crmContact) : new Response(null, { status: 404 });
      }
      assert.equal(request.url, "https://api.resend.com/emails");
      assert.equal(request.method, "POST");
      assert.equal(request.headers.get("authorization"), "Bearer test-only-value");
      notifications.push({ idempotencyKey: request.headers.get("idempotency-key"), ...(await request.json()) });
      return Response.json({ id: "synthetic-" + crypto.randomUUID() }, { status: rejectNotifications ? 503 : 200 });
    },
    serviceBindings: {
      OUTREACH_TRANSPORT: async (request) => {
        assert.equal(request.headers.get("authorization"), "Bearer " + transportProof);
        const payload = await request.json();
        const path = new URL(request.url).pathname;
          if (path === "/send-window") {
            return Response.json({ open: await mailboxWindowOpen({ latestSent: async () => sentWindow }, () => Date.parse(clock)) });
          }
        if (path === "/inbox") {
          inboxRequests.push(payload);
          return Response.json({
            page: payload.page, totalPages: 1, messages: [
              { uid: 17, folder: "INBOX", date: clock, messageId: "<original@example.test>",
                sender: "sender@example.test", addressedToMailbox: true },
              { uid: 18, folder: "INBOX", date: clock, messageId: "<original@example.test>",
                sender: "sender@example.test", addressedToMailbox: true },
              { uid: 19, folder: "INBOX", date: clock, messageId: null,
                sender: "sender@example.test", addressedToMailbox: true },
              { uid: 17, folder: "INBOX", date: clock, messageId: "<other@example.test>",
                sender: "other@example.test", addressedToMailbox: true },
            ],
          });
        }
        if (path === "/inbox-content") {
          assert.deepEqual(payload, { uid: 17, to: "sender@example.test" });
          return Response.json({ thread: { messageId: sourceMessageId, subject: "Incoming", text: inboundStop ? "STOP" : "Synthetic enquiry",
            contentHash: sourceHash, answered: false } });
        }
        if (path === "/sent-evidence") {
          if (payload.thread) assert.deepEqual(payload.thread, {
            messageId: sourceMessageId, subject: stagedReply.subject, text: dispatches.find(d => d.outreach_id === payload.outreach_id)?.text ?? stagedReply.text,
          });
          return Response.json({ proof: (payload.thread ? replyEvidence : sentProof === payload.to) ? "a".repeat(64) : null });
        }
        assert.equal(path, "/send");
        dispatches.push(payload);
        if (pauseTransport) await pauseTransport();
        if (transportStatus === "lost_response") return new Response(null, { status: 502 });
        return Response.json({ status: transportStatus, reference: payload.outreach_id,
          reason: { temporary_rejection: "preflight_unavailable", permanent_rejection: "provider_rejected_request" }[transportStatus] });
      },
    },
  }));
  db = await runtime.getD1Database("DB");
  restore = await runtime.getD1Database("RESTORE");
  for (const target of [db, restore]) {
    await applySql("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT UNIQUE)", target);
  }
  for (const name of [...baseMigrations, governanceMigration, deliveryMigration, hostingerMigration, replyMigration, replyGateMigration, privateApprovalMigration]) await applyMigration(name);
  await applySql(crmSchema);
});

after(async () => runtime?.dispose());
beforeEach(async () => {
  notifications = [];
  dispatches = [];
  pauseTransport = undefined;
  providerSends = [];
  sentWindow = { data: [], pagination: { page: 1, perPage: 1, total: 0, totalPages: 0 } };
  inboxRequests = [];
  sentProof = null;
  replyEvidence = false;
  inboundStop = false;
  crmContact = null;
  portalId = 248210928;
  contactReads = 0;
  transportStatus = "accepted";
  rejectNotifications = false;
  await applySql(`DELETE FROM transactional_email_receipts;
    DELETE FROM transactional_email_events;
    DELETE FROM hostinger_webhook_hints;
    DELETE FROM hostinger_thread_replies;
    DELETE FROM hostinger_inbox_messages;
    DELETE FROM hostinger_dispatch_intents;
    DELETE FROM submissions;
    DELETE FROM outreach_ledger;
    DELETE FROM outreach_dispatch_approvals;
    DELETE FROM prospect_queue;
    DELETE FROM email_suppressions;
    DELETE FROM crm_lead_links;
    DELETE FROM internal_rate_limit;
    UPDATE outreach_send_gate SET last_send_at = NULL, last_outreach_id = NULL;`);
  await attestCrm();
});

function submit(kind, payload, ip = "192.0.2.20", extra = {}) {
  return runtime.dispatchFetch(origin + "/api/submissions/" + kind, {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": ip, ...extra },
    body: JSON.stringify(payload),
  });
}

function outreach(path, data, token = emailToken) {
  return runtime.dispatchFetch(origin + "/internal/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + token, "x-test-governance-core": "1" },
    body: JSON.stringify(data),
  });
}

for (const [kind, fields] of Object.entries(fixtures)) {
  test(kind + " validates and stores its CRM routing kind, notifying once per recipient", async () => {
    const payload = { ...base, ...fields };
    assert.equal((await submit(kind, { ...payload, email: "invalid" })).status, 422);
    assert.equal((await submit(kind, { ...payload, companyFax: "bot" })).status, 200);
    assert.equal((await submit(kind, { ...payload, oversized: "€".repeat(17_000) })).status, 413);
    assert.equal((await submit(kind, payload, "192.0.2.20", { "x-test-db-down": "1" })).status, 500);
    assert.equal(await db.prepare("SELECT count(*) AS total FROM submissions").first("total"), 0);
    assert.equal(notifications.length, 0);

    const results = await Promise.all([submit(kind, payload), submit(kind, payload, "192.0.2.21")]);
    assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
    const successful = await results.find(({ status }) => status === 201).json();
    assert.equal(successful.emailed, true);
    const { results: rows } = await db.prepare("SELECT kind, status, email_notified FROM submissions").all();
    assert.deepEqual(rows, [{ kind, status: "new", email_notified: 1 }]);
    assert.equal(notifications.length, 2);
    assert.deepEqual(new Map(notifications.map((notice) => [notice.to[0], notice.idempotencyKey])),
      new Map([[base.email, "submission-ack/" + successful.id], ["team@example.test", "submission-team/" + successful.id]]));

    rejectNotifications = true;
    const failed = await submit(kind, { ...payload, email: "second@example.test" });
    assert.equal(failed.status, 201);
    assert.equal((await failed.json()).emailed, false);
    assert.equal(await db.prepare("SELECT email_notified FROM submissions WHERE email = 'second@example.test'").first("email_notified"), 0);
  });
}

test("the IP limiter admits six different requests across all submission kinds", async () => {
  const kinds = Object.keys(fixtures);
  const responses = await Promise.all(Array.from({ length: 12 }, (_, i) => {
    const kind = kinds[i % kinds.length];
    return submit(kind, { ...base, ...fixtures[kind], email: `burst-${i}@example.test` });
  }));
  assert.equal(responses.filter(({ status }) => status === 201).length, 6);
  assert.equal(responses.filter(({ status }) => status === 429).length, 6);
  assert.equal(notifications.length, 12);
});

async function prospect(id, basis = "Documented synthetic permission") {
  const domain = `${id}.example.test`;
  const to = `contact@${domain}`;
  await db.prepare(`INSERT INTO prospect_queue (
    prospect_id, company_name, company_domain_norm, business_email_norm, prospect_category,
    contact_source_url, source_verified_at, contact_verification_status,
    company_duplicate_status, contact_duplicate_status, suppression_status,
    previous_outreach_status, lawful_outreach_basis, lawful_outreach_assessed_at, consent_evidence_ref, consent_verified_at, qualification_status,
    email_draft_subject, email_draft_body, draft_verified_at, founder_authorization_status,
    founder_authorized_at, operational_readiness_status
  ) VALUES (?1, 'Synthetic prospect', ?2, ?3, 'ai_training_data_buyer',
    ?4, ?5, 'published_verified', 'clear', 'clear', 'clear', 'none', ?6, ?5, 'synthetic-consent', ?5, 'ELIGIBLE',
    'Approved subject', 'Approved synthetic draft', ?5, 'authorized', ?5, 'ready')`)
    .bind(id, domain, to, "https://" + domain, clock, basis).run();
  return to;
}

async function reserve(id) {
  return outreach("outreach/reserve", { prospect_id: id, idempotency_key: "test-key-" + id });
}

test("D1 serializes reservations and a claimed dispatch calls only the bound transport once", async () => {
  const recipients = new Map();
  for (const id of ["alpha", "beta"]) recipients.set(id, await prospect(id));
  const approvals = await Promise.all([reserve("alpha"), reserve("beta"), reserve("alpha")]);
  assert.deepEqual(approvals.map(({ status }) => status).sort(), [201, 409, 409]);
  const { outreach_id } = await approvals.find(({ status }) => status === 201).json();
  const winner = await db.prepare("SELECT prospect_id FROM outreach_ledger WHERE outreach_id = ?1").bind(outreach_id).first("prospect_id");
  for (const token of [readToken, execToken, operatorToken]) {
    assert.equal((await outreach("outreach/dispatch", { outreach_id }, token)).status, 403);
  }
  assert.equal((await outreach("outreach/outcome", { outreach_id, state: "reconciled_not_sent", provider_ref: "synthetic-ref" })).status, 403);
  const result = await Promise.all([1, 2].map(() =>
    outreach("outreach/dispatch", { outreach_id, to: "unapproved@example.test", text: "unapproved" })));
  assert.deepEqual(result.map(({ status }) => status).sort(), [202, 409]);
  assert.deepEqual(dispatches, [{ outreach_id, to: recipients.get(winner), subject: "Approved subject", text: "Approved synthetic draft" }]);
  assert.equal(notifications.length, 0);
  assert.equal(await db.prepare("SELECT state FROM outreach_ledger").first("state"), "accepted");
});

for (const [providerStatus, ledgerState] of [
  ["lost_response", "ambiguous"], ["temporary_rejection", "failed"], ["permanent_rejection", "failed"],
]) {
  test("dispatch persists " + providerStatus + " and prevents implicit retries", async () => {
    transportStatus = providerStatus;
    await prospect("alpha");
    await prospect("beta");
    const { outreach_id } = await (await reserve("alpha")).json();
    assert.equal((await outreach("outreach/dispatch", { outreach_id })).status, 503);
    assert.equal((await reserve("beta")).status, 409);
    assert.equal((await outreach("outreach/dispatch", { outreach_id })).status, 409);
    assert.equal(dispatches.length, 1);
    const row = await db.prepare("SELECT state, error_detail FROM outreach_ledger").first();
    assert.deepEqual(row, { state: ledgerState, error_detail: ledgerState === "failed" ?
      (providerStatus === "temporary_rejection" ? "temporary_rejection:preflight_unavailable" :
        "permanent_rejection:provider_rejected_request") : null });
    if (ledgerState === "ambiguous") {
      const reconciled = await outreach("outreach/outcome", {
        outreach_id, state: "reconciled_not_sent", provider_ref: "unproved",
      }, operatorToken);
      assert.equal(reconciled.status, 409);
    }
  });
}

test("a clear suppression screening cannot establish lawful eligibility", async () => {
  const recipient = await prospect("alpha", " ");
  const screening = await outreach("suppressions/screen", { email: "unlisted@example.test" }, readToken);
  assert.equal(screening.status, 200);
  assert.equal((await screening.json()).eligible, false);
  assert.equal((await reserve("alpha")).status, 409);
  assert.equal(dispatches.length, 0);
  assert.equal(await db.prepare("SELECT count(*) AS total FROM email_suppressions WHERE email_norm = ?1").bind(recipient).first("total"), 0);
});

test("D1 blocks absent, stale and inconsistent CRM evidence at reserve and dispatch", async () => {
  const recipient = await prospect("alpha");
  await db.prepare("DELETE FROM crm_evidence_checkpoint").run();
  assert.equal((await reserve("alpha")).status, 503);
  await attestCrm("2026-12-09T06:00:00.000Z");
  assert.equal((await reserve("alpha")).status, 503);
  await attestCrm();
  const approved = await reserve("alpha");
  assert.equal(approved.status, 201);
  const { outreach_id } = await approved.json();
  await db.prepare(`INSERT INTO crm_lead_links(email,hubspot_contact_id,classification,verified_at)
    VALUES (?1,'synthetic-contact','genuine',?2)`).bind(recipient, clock).run();
  assert.equal((await outreach("outreach/dispatch", { outreach_id })).status, 409);
  assert.equal(dispatches.length, 0);
  await attestCrm();
  assert.equal((await outreach("outreach/dispatch", { outreach_id })).status, 409);
  assert.equal(dispatches.length, 0);
  await db.prepare("UPDATE crm_lead_links SET classification = 'changed'").run();
  assert.equal((await reserve("alpha-revised")).status, 409);
  await prospect("beta");
  assert.equal((await reserve("beta")).status, 503);
});

test("D1 blocks missing consent even when the lawful basis and CRM evidence are present", async () => {
  await prospect("alpha");
  await db.prepare("UPDATE prospect_queue SET consent_evidence_ref = NULL").run();
  assert.equal((await reserve("alpha")).status, 409);
  assert.equal(dispatches.length, 0);
});

function assertion(principal, extra = {}, signer = keys.privateKey) {
  const json = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = json({ alg: "RS256", kid: testJwk.kid }) + "." + json({
    iss: issuer, aud: [audience], exp: Math.floor(Date.now() / 1000) + 120,
    common_name: principal, ...extra,
  });
  return payload + "." + sign("RSA-SHA256", Buffer.from(payload), signer).toString("base64url");
}

function stagingAccessAssertion(extra = {}) {
  const json = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = json({ alg: "RS256", kid: testJwk.kid });
  const payload = json({
    iss: issuer, aud: [audience], exp: Math.floor(Date.now() / 1000) + 120,
    type: "app", sub: "synthetic-staging-operator", email: "synthetic-operator@example.test", ...extra,
  });
  const input = header + "." + payload;
  return input + "." + sign("RSA-SHA256", Buffer.from(input), keys.privateKey).toString("base64url");
}

test("Workers verifies the Access signature and confines each principal to its allowed operations", async () => {
  const gateway = (path, jwt, method = "GET") => runtime.dispatchFetch(origin + "/internal/workflow/" + path, {
    method, headers: { "cf-access-jwt-assertion": jwt, authorization: "Bearer " + emailToken, "x-workflow-id": "muffin-data-email-desk" },
  });
  const read = assertion("synthetic-commercial-principal");
  const report = assertion("synthetic-report-principal");
  const email = assertion("synthetic-email-principal");
  const status = await gateway("outreach/status", read);
  assert.equal(status.status, 200, "certificate requests: " + certRequests + "; " + await status.text());
  assert.equal((await gateway("outreach/status", report)).status, 200);
  assert.equal((await gateway("outreach/reserve", read, "POST")).status, 404);
  assert.equal((await gateway("outreach/dispatch", report, "POST")).status, 404);
  assert.equal((await gateway("suppressions/import", read, "POST")).status, 404);
  assert.equal((await gateway("outreach/outcome", email, "POST")).status, 404);
  assert.equal((await gateway("mail/reply/approve", email, "POST")).status, 404);
  for (const path of ["outreach/reserve", "outreach/dispatch", "mail/reply/reserve", "mail/reply/dispatch", "suppressions/import"]) {
    assert.equal((await gateway(path, email, "POST")).status, 404);
  }
  assert.equal((await gateway("outreach/status", assertion("unknown"))).status, 401);
  assert.equal((await gateway("outreach/status", assertion("synthetic-email-principal", { aud: ["other"] }))).status, 401);
  assert.equal((await gateway("outreach/status", assertion("synthetic-email-principal", { exp: 1 }))).status, 401);
  assert.equal((await gateway("outreach/status", assertion("synthetic-email-principal", {}, generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey))).status, 401);
  assert.equal((await runtime.dispatchFetch(origin + "/internal/outreach/reserve", {
    method: "POST", headers: { authorization: "Bearer " + emailToken },
  })).status, 404);
});

test("machine status needs Service Auth and the original status HMAC", async () => {
  const id = "a".repeat(32) + ".access";
  const jwt = stagingAccessAssertion({ common_name: id, sub: "", type: "app", aud: ["b".repeat(64)], email: undefined });
  const client = probeClient("staging", { CF_ACCESS_CLIENT_ID: id, CF_ACCESS_CLIENT_SECRET: "synthetic-only-credential", NONPROD_PROBE_KEY: "bc".repeat(32) },
    (url, options) => runtime.dispatchFetch(url, { ...options, headers: { ...options.headers, "cf-access-jwt-assertion": jwt } }));
  await checkStagingEmailDesk(stagingKey, client.get);
  await assert.rejects(checkStagingEmailDesk("fe".repeat(32), client.get), /Signed gateway/);
  await assert.rejects(checkStagingEmailDesk(stagingKey, (url, opts) => runtime.dispatchFetch(url, opts)), /Signed gateway/);
});

test("staging accepts signed Email Desk status checks and never reaches a mail provider", async () => {
  const path = "/internal/workflow/outreach/status";
  const endpoint = stagingOrigin + path;
  let validHeaders;
  const request = async (url, options) => {
    assert.equal(url, endpoint);
    assert.equal(options.redirect, "error");
    const headers = { ...options.headers };
    if (headers["x-muffin-staging-signature"]) {
      headers["cf-access-jwt-assertion"] = stagingAccessAssertion();
    }
    const response = await runtime.dispatchFetch(url, { ...options, headers });
    if (options.headers["x-muffin-staging-signature"]) {
      validHeaders = headers;
      assert.equal(response.headers.get("Cache-Control"), "no-store");
    }
    return response;
  };
  await checkStagingEmailDesk(stagingKey, request);
  await assert.rejects(checkStagingEmailDesk("fe".repeat(32), request), /Signed gateway probe must succeed/);
  await checkStagingEmailDesk(stagingKey, request);
  const now = Math.floor(Date.now() / 1000);
  for (const expires of [now - 1, now + 120]) {
    const signature = createHmac("sha256", stagingKey)
      .update(`muffin-staging-email-desk-v1\nGET\n${endpoint}\n${expires}`).digest("base64url");
    const headers = { "x-muffin-staging-expires": String(expires), "x-muffin-staging-signature": signature };
    assert.equal((await runtime.dispatchFetch(endpoint, { headers })).status, 401);
  }
  assert.equal((await runtime.dispatchFetch(endpoint, { headers: {
    "cf-access-jwt-assertion": assertion("synthetic-email-principal"), authorization: "Bearer " + emailToken,
  } })).status, 401);
  assert.equal((await runtime.dispatchFetch(endpoint + "?send=1", { headers: validHeaders })).status, 404);
  assert.equal((await runtime.dispatchFetch(origin + path, { headers: validHeaders })).status, 401);
  assert.equal((await runtime.dispatchFetch(endpoint, { method: "POST", headers: validHeaders })).status, 405);
  for (const route of ["outreach/reserve", "outreach/dispatch", "mail/reply/dispatch", "suppressions/import"]) {
    assert.equal((await runtime.dispatchFetch(stagingOrigin + "/internal/workflow/" + route, {
      method: "POST", headers: validHeaders,
    })).status, 404);
  }
  assert.equal(dispatches.length, 0);
  assert.equal(providerSends.length, 0);
  assert.equal(notifications.length, 0);
});

test("workerd runs the private REST adapter against mock HTTPS only", async () => {
  const invoke = (authorization, body) => runtime.dispatchFetch(origin + "/synthetic-adapter/send", {
    method: "POST", headers: { authorization }, body: JSON.stringify(body),
  });
  const message = { outreach_id: "out_synthetic001", to: "approved@example.test", subject: "Approved", text: "Synthetic only" };
  assert.equal((await invoke("Bearer wrong", message)).status, 401);
  assert.equal((await invoke("Bearer " + transportProof, { ...message, subject: "Synthetic\r\nCc: extra@example.test" })).status, 400);
  const response = await invoke("Bearer " + transportProof, message);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "accepted", reference: message.outreach_id });
  assert.deepEqual(providerSends, [{
    to: [message.to], displayName: "Muffin Data", subject: "Approved", text: "Synthetic only\n\nReference: " + message.outreach_id,
  }]);
});

test("Hostinger webhook requires canonical HTTPS and Bearer and commits exact replays only once", async () => {
  const notify = (authorization, body, baseUrl = origin) => runtime.dispatchFetch(baseUrl + "/api/webhooks/hostinger", {
    method: "POST", headers: { authorization, "content-type": "application/json" }, body,
  });
  assert.equal((await notify("Bearer wrong", "{}")).status, 401);
  assert.equal((await notify("Bearer " + webhookBearer, "{}", "https://muffindata.online")).status, 404);
  assert.equal((await notify("Bearer " + webhookBearer, "{")).status, 400);
  assert.equal((await notify("Bearer " + webhookBearer, " ".repeat(65537))).status, 413);
  const results = await Promise.all(Array.from({ length: 8 }, () => notify("Bearer " + webhookBearer, '{"sample":true}')));
  assert.ok(results.every((response) => response.status === 200));
  assert.equal(await db.prepare("SELECT count(*) AS total FROM hostinger_webhook_hints").first("total"), 1);
  assert.equal(await db.prepare("SELECT count(*) AS total FROM hostinger_inbox_messages").first("total"), 0);
  assert.equal(providerSends.length, 0);
});

test("Inbox reconciliation is operator-only and D1 deduplicates trusted RFC Message-IDs", async () => {
  const check = (token) => runtime.dispatchFetch(origin + "/internal/mail/inbox", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ page: 1, since: "2026-12-08" }),
  });
  assert.equal((await check(emailToken)).status, 403);
  assert.equal(inboxRequests.length, 0);
  const first = await check(operatorToken);
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { ok: true, page: 1, total_pages: 1, examined: 4, needs_review: 1, inserted: 1 });
  assert.equal((await (await check(operatorToken)).json()).inserted, 0);
  assert.equal(await db.prepare("SELECT count(*) AS total FROM hostinger_inbox_messages").first("total"), 1);
  assert.equal(providerSends.length, 0);
});

test("Sent evidence uses the pinned dispatch recipient and never infers non-acceptance", async () => {
  transportStatus = "lost_response";
  const recipient = await prospect("alpha");
  const { outreach_id } = await (await reserve("alpha")).json();
  assert.equal((await outreach("outreach/dispatch", { outreach_id })).status, 503);
  const evidence = (token) => outreach("mail/sent-evidence", { outreach_id }, token);
  assert.equal((await evidence(emailToken)).status, 403);
  assert.equal((await evidence(operatorToken)).status, 409);
  assert.equal(await db.prepare("SELECT state FROM outreach_ledger").first("state"), "ambiguous");
  await db.prepare("UPDATE prospect_queue SET business_email_norm = 'changed@example.test'").run();
  sentProof = recipient;
  assert.equal((await evidence(operatorToken)).status, 200);
  assert.equal(await db.prepare("SELECT state FROM outreach_ledger").first("state"), "reconciled_sent");
  assert.equal(await db.prepare("SELECT provider_message_ref FROM outreach_ledger").first("provider_message_ref"),
    "hostinger-sent-" + "a".repeat(64));
  assert.equal(dispatches.length, 1);
});

test("CRM link review only verifies an exact existing contact and cannot create a duplicate", async () => {
  const message_digest = "b".repeat(64);
  await db.prepare("INSERT INTO hostinger_inbox_messages VALUES (?1, 17, 'sender@example.test', ?2, ?2)")
    .bind(message_digest, clock).run();
  const check = (token) => outreach("mail/crm-link", { message_digest }, token);
  assert.equal((await check(readToken)).status, 403);
  assert.equal((await (await check(operatorToken)).json()).status, "link_requires_review");
  await db.prepare(`INSERT INTO crm_lead_links (email, hubspot_contact_id, classification)
    VALUES ('sender@example.test', '123', 'genuine')`).run();
  assert.equal((await (await check(operatorToken)).json()).status, "crm_unverified");
  crmContact = { id: "123", archived: false, properties: { email: "wrong@example.test" } };
  assert.equal((await (await check(operatorToken)).json()).status, "crm_unverified");
  crmContact.properties.email = "sender@example.test";
  portalId = 248254589;
  const readsBeforeMismatch = contactReads;
  assert.equal((await (await check(operatorToken)).json()).status, "ACCOUNT_MISMATCH");
  assert.equal(contactReads, readsBeforeMismatch);
  portalId = 248210928;
  assert.equal((await (await check(operatorToken)).json()).status, "link_verified");
  assert.equal(await db.prepare("SELECT count(*) AS total FROM crm_lead_links").first("total"), 1);
});

const replyPath = (path, data, token) => outreach("mail/reply/" + path, data, token);
const stagedReply = {
  message_digest: createHash("sha256").update(sourceMessageId).digest("hex"),
  source_content_hash: sourceHash,
  subject: "Re: Incoming",
  text: "Would you be open to a founder-led meeting? Please share your preferred date, time and timezone. Reply STOP to opt out.\n\nBest regards,\nKush Soni\nFounder & Managing Director\nMuffin Data\nhttps://muffindata.online",
  consent_ref: "synthetic-consent-proof", lawful_basis_ref: "synthetic-request-basis",
};

async function captureInbox() {
  assert.equal((await outreach("mail/inbox", { page: 1, since: "2026-12-08" }, operatorToken)).status, 200);
}

async function linkReplyEnquiry() {
  await db.prepare(`INSERT INTO crm_lead_links (email, hubspot_contact_id, inbox_uid, classification, verified_at)
    VALUES ('sender@example.test', '123', 17, 'genuine', ?1)`).bind(clock).run();
  crmContact = { id: "123", archived: false, properties: { email: "sender@example.test" } };
  await attestCrm();
}

async function approveReply() {
  await captureInbox();
  await linkReplyEnquiry();
  const approval = await replyPath("approve", stagedReply, operatorToken);
  assert.equal(approval.status, 200, JSON.stringify(await approval.clone().json()));
  return (await approval.json()).reply_id;
}

test("Founder meeting candidate passes operator approval, private dispatch and Sent reconciliation", async () => {
  await captureInbox();
  await linkReplyEnquiry();
  const candidate = await prepareReply({
    folder: "INBOX", uid: 17, messageId: sourceMessageId, thread: sourceMessageId,
    subject: "Incoming", body: "Could we schedule a meeting?"
  }, {portal: 248210928, genuine: true, consent: true, lawfulBasis: true, suppressed: false,
      duplicate: false, reserved: false, historyChecked: true, sourceChecked: true, hold: false});
  assert.equal(candidate.state, "draft");
  const approval = await replyPath("approve", { ...stagedReply, text: candidate.text }, operatorToken);
  assert.equal(approval.status, 200);
  const {reply_id} = await approval.json();
  assert.equal(await schedulerRequest(), "attempted");
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].text, candidate.text);
  replyEvidence = true;
  assert.equal((await replyPath("reconcile", {reply_id, outcome:"sent"}, operatorToken)).status, 200);
  assert.equal(await schedulerRequest(), "idle");
  assert.equal(dispatches.length, 1);
});

function schedulerRequest(options = {}) {
  return runtime.dispatchFetch(origin + '/synthetic-scheduler', {
    method: 'POST', body: JSON.stringify({ key: privateKey, ...options }),
  }).then((response) => response.json()).then(({ result }) => result);
}

test('Written approval stays off the scheduler and only the pinned manual dispatch can claim it once', async () => {
  await captureInbox();
  const draft = { ...stagedReply, purpose: 'written_review',
    text: 'Thanks for explaining your preference. I am happy to continue by email.' };
  const pin = createHash('sha256').update(JSON.stringify([draft.subject, draft.text])).digest('hex');
  const approve = (input, token = operatorToken, options = {}) => runtime.dispatchFetch(origin + '/internal/mail/reply/approve', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json',
      'x-test-governance-core': '1', 'x-test-written-digest': options.digest ?? draft.message_digest,
      'x-test-written-sha': pin, 'x-test-written-sending': options.sending ?? 'false' },
    body: JSON.stringify(input),
  });
  assert.equal((await approve(draft, emailToken)).status, 403);
  assert.equal((await approve(draft)).status, 409);
  await linkReplyEnquiry();
  assert.equal((await replyPath('approve', draft, operatorToken)).status, 409);
  assert.equal((await approve({ ...draft, text: draft.text + ' Changed.' })).status, 409);
  assert.equal((await approve(draft, operatorToken, { digest: 'a'.repeat(64) })).status, 409);
  assert.equal((await approve(draft, operatorToken, { sending: 'true' })).status, 409);
  const response = await approve(draft);
  assert.equal(response.status, 200, JSON.stringify(await response.clone().json()));
  const { reply_id, state } = await response.json();
  assert.match(reply_id, /^reply_written_/);
  assert.equal(state, 'approved');
  assert.equal((await approve(draft)).status, 409);
  assert.equal(await schedulerRequest(), 'idle');
  assert.equal(dispatches.length, 0);
  assert.equal(await db.prepare('SELECT state FROM hostinger_thread_replies WHERE reply_id = ?1').bind(reply_id).first('state'), 'approved');
  const target = { id: reply_id, recipient: 'sender@example.test', digest: draft.message_digest, draftHash: pin,
    expiresAt: new Date(Date.parse(clock) + 60_000).toISOString() };
  const manual = (pins = target, options = {}) => runtime.dispatchFetch(origin + '/synthetic-written-once', {
    method: 'POST', body: JSON.stringify({ target: pins, key: privateKey, ...options }),
  }).then((r) => r.json()).then(({ result }) => result);
  assert.equal(await manual(target, { key: '0'.repeat(64) }), 'unauthorized');
  assert.equal(await manual(target, { appEnv: 'staging' }), 'disabled');
  assert.equal(await manual(target, { sending: 'true' }), 'disabled');
  assert.equal(await manual({ ...target, expiresAt: clock }), 'disabled');
  assert.equal(await manual({ ...target, draftHash: 'a'.repeat(64) }), 'held');
  const outcomes = await Promise.all(Array.from({ length: 8 }, () => manual()));
  assert.equal(outcomes.filter((outcome) => outcome === 'attempted').length, 1);
  assert.equal(await manual(), 'held');
  assert.deepEqual(dispatches.map(({ outreach_id, to, subject, text }) => ({ outreach_id, to, subject, text })),
    [{ outreach_id: reply_id, to: target.recipient, subject: draft.subject, text: draft.text }]);
});

async function prepareColdDraft(id = 'alpha') {
  const recipient = await prospect(id);
  const { subject, text } = stagedReply;
  await db.prepare('UPDATE prospect_queue SET email_draft_subject = ?1, email_draft_body = ?2 WHERE prospect_id = ?3')
    .bind(subject, text, id).run();
  return { prospect_id: id, recipient, subject, text };
}

test('Private scheduler rejects public HTTP, a wrong principal, disabled flags and nonproduction', async () => {
  await approveReply();
  assert.equal((await runtime.dispatchFetch(origin + '/synthetic-scheduler-http')).status, 404);
  assert.equal(await schedulerRequest({ enabled: false }), 'not_called');
  assert.equal(await schedulerRequest({ key: 'ef'.repeat(32) }), 'unauthorized');
  assert.equal(await schedulerRequest({ governanceDisabled: true }), 'disabled');
  assert.equal(await schedulerRequest({ env: 'staging' }), 'disabled');
  assert.equal(await schedulerRequest({ mode: 'unrecognized' }), 'disabled');
  assert.equal(await schedulerRequest({ mode: 'internal_test' }), 'disabled');
  assert.equal(await schedulerRequest({ mode: 'internal_test', recipient: 'internal@example.test' }), 'disabled');
  assert.equal(await schedulerRequest({ now: '2026-12-31T18:30:00.000Z' }), 'closed');
  assert.equal(await db.prepare('SELECT state FROM hostinger_thread_replies').first('state'), 'approved');
  assert.equal(dispatches.length, 0);
});

test('Internal-test mode approves and sends one pinned reply without a commercial CRM classification', async () => {
  await captureInbox();
  const recipient = 'sender@example.test';
  const testMode = { mode: 'internal_test', recipient, digest: stagedReply.message_digest, sending: 'false' };
  const approve = (token, digest) => runtime.dispatchFetch(origin + '/internal/mail/reply/approve', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json',
      'x-test-governance-core': '1', 'x-test-internal-digest': digest },
    body: JSON.stringify({ ...stagedReply, purpose: 'internal_test' }),
  });
  assert.equal((await approve(emailToken, testMode.digest)).status, 403);
  assert.equal((await approve(operatorToken, 'b'.repeat(64))).status, 409);
  const approved = await approve(operatorToken, testMode.digest);
  assert.equal(approved.status, 200, JSON.stringify(await approved.clone().json()));
  const { reply_id: replyId } = await approved.json();
  assert.match(replyId, /^reply_test_/);
  assert.equal(await schedulerRequest(), 'idle');
  assert.equal(dispatches.length, 0);
  const externalDraft = await prepareColdDraft();
  assert.notEqual(externalDraft.recipient, recipient);
  assert.equal((await outreach('outreach/draft/approve', externalDraft, operatorToken)).status, 201);
  assert.equal(await schedulerRequest({ ...testMode, sending: 'true' }), 'disabled');
  assert.equal(await schedulerRequest({ ...testMode, recipient: 'different@example.test' }), 'idle');
  const outcomes = await Promise.all(Array.from({ length: 8 }, () => schedulerRequest(testMode)));
  assert.equal(outcomes.filter(outcome => outcome === 'attempted').length, 1);
  assert.deepEqual(dispatches.map(({ outreach_id, to }) => ({ outreach_id, to })), [{ outreach_id: replyId, to: recipient }]);
  assert.equal(await db.prepare('SELECT state FROM hostinger_thread_replies WHERE reply_id = ?1')
    .bind(replyId).first('state'), 'accepted');
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM outreach_ledger').first('n'), 0);
  assert.equal(await schedulerRequest(testMode), 'idle');
  assert.equal(dispatches.length, 1);
});

test('workerd can invoke the named private dispatch RPC without an HTTP route or Access token', async () => {
  const bundle = await build({ absWorkingDir: cwd, entryPoints: ['worker/private-dispatch.js'],
    bundle: true, format: 'esm', write: false, external: ['cloudflare:workers'] });
  const rpcRuntime = new Miniflare(convertV4MiniflareOptions({ workers: [
    { name: 'probe', modules: true, compatibilityDate: '2025-09-01',
      script: `export default { async fetch(_request, env) {
        return Response.json([
          await env.GOVERNANCE_DISPATCH.run('wrong-key'),
          await env.GOVERNANCE_DISPATCH.run(env.TEST_KEY),
        ]);
      } };`,
      bindings: { TEST_KEY: privateKey },
      serviceBindings: { GOVERNANCE_DISPATCH: { name: 'governance', entrypoint: 'PrivateDispatch' } } },
    { name: 'governance', modules: true, compatibilityDate: '2025-09-01',
      script: bundle.outputFiles[0].text,
      bindings: { PRIVATE_DISPATCH_KEY: privateKey, APP_ENV: 'production', PRIVATE_DISPATCH_ENABLED: 'false' } },
  ] }));
  try {
    const response = await rpcRuntime.dispatchFetch('https://synthetic.example.test');
    assert.deepEqual(await response.json(), ['unauthorized', 'disabled']);
  } finally {
    await rpcRuntime.dispose();
  }
});

test('Private scheduler readiness authenticates both hops and only reads HubSpot portal identity', async () => {
  const bundle = async entry => (await build({absWorkingDir:cwd, entryPoints:[entry], bundle:true,
    format:'esm', write:false, external:['cloudflare:workers']})).outputFiles[0].text;
  const schedulerScript = await bundle('worker/outreach-scheduler.js');
  const governanceScript = await bundle('worker/private-dispatch.js');
  let account = 248210928;
  let reads = 0;
  const runtime = new Miniflare(convertV4MiniflareOptions({workers:[
    ...['good', 'bad'].map(name => ({name, modules:true, compatibilityDate:'2025-09-01',
      script:'export default {async fetch(_,env){return Response.json(await env.SCHEDULER.check())}}',
      serviceBindings:{SCHEDULER:{name:'scheduler-'+name,entrypoint:'SchedulerReadiness'}}})),
    ...['good', 'bad'].map(name => ({name:'scheduler-'+name, modules:true, compatibilityDate:'2025-09-01',
      script:schedulerScript, bindings:{PRIVATE_DISPATCH_KEY:name==='good'?privateKey:'wrong'},
      serviceBindings:{GOVERNANCE_DISPATCH:{name:'governance',entrypoint:'PrivateDispatch'}}})),
    {name:'governance', modules:true, compatibilityDate:'2025-09-01', script:governanceScript,
      bindings:{APP_ENV:'production', PRIVATE_DISPATCH_KEY:privateKey,HUBSPOT_INBOX_READ_TOKEN:'synthetic-read-only'},
      outboundService:async request=>{
        assert.equal(request.url,'https://api.hubapi.com/account-info/v3/details');
        assert.equal(request.method,'GET');
        assert.equal(request.headers.get('authorization'),'Bearer synthetic-read-only');
        reads++;
        return Response.json({portalId:account});
      }},
  ]}));
  try {
    const check = async name => (await (await runtime.getWorker(name)).fetch('https://synthetic.example.test/')).json();
    assert.deepEqual(await check('bad'), {scheduler:'unauthorized'});
    assert.equal(reads,0);
    assert.deepEqual(await check('good'), {scheduler:'authenticated',hubspot:'portal_verified'});
    account = 123;
    assert.deepEqual(await check('good'), {scheduler:'authenticated',hubspot:'ACCOUNT_MISMATCH'});
    assert.equal(reads,2);
  } finally {await runtime.dispose();}
});

test('staging scheduler reaches only the staging RPC and never calls its mock transport', async () => {
  const bundle = await build({ absWorkingDir: cwd, stdin: { resolveDir: cwd, contents: `
    import scheduler from './worker/outreach-scheduler.js';
    export default { async fetch(request, env) {
      if (new URL(request.url).pathname === '/http') return scheduler.fetch();
      let result = 'not_called';
      await scheduler.scheduled(null, { PRIVATE_DISPATCH_ENABLED: env.PRIVATE_DISPATCH_ENABLED,
        PRIVATE_DISPATCH_KEY: env.TEST_KEY, GOVERNANCE_DISPATCH: { async run(key) {
          result = await env.GOVERNANCE_DISPATCH.run(key);
          return result;
        } } });
      return Response.json(result);
    } };` }, bundle: true, format: 'esm', write: false, external: ['cloudflare:workers'] });
  const governanceBundle = await build({ absWorkingDir: cwd, entryPoints: ['worker/private-dispatch.js'],
    bundle: true, format: 'esm', write: false, external: ['cloudflare:workers'] });
  let transportCalls = 0;
  const workers = [
    ...['false', 'true'].map(active => ({
      name: `muffin-data-outreach-scheduler-staging-${active}`,
      modules: true, compatibilityDate: '2025-09-01', script: bundle.outputFiles[0].text,
      bindings: { TEST_KEY: privateKey, PRIVATE_DISPATCH_ENABLED: active },
      serviceBindings: { GOVERNANCE_DISPATCH: { name: 'muffin-data-staging', entrypoint: 'PrivateDispatch' } },
    })),
    { name: 'muffin-data-staging', modules: true, compatibilityDate: '2025-09-01',
      script: governanceBundle.outputFiles[0].text,
      bindings: { APP_ENV: 'staging', PRIVATE_DISPATCH_KEY: privateKey, PRIVATE_DISPATCH_ENABLED: 'true',
        PRIVATE_DISPATCH_MODE: 'commercial', OUTREACH_GOVERNANCE_ENABLED: 'true', OUTREACH_SENDING_ENABLED: 'true',
        HOSTINGER_INBOUND_ENABLED: 'true', OUTREACH_TRANSPORT_KEY: transportProof },
      d1Databases: { DB: 'synthetic-staging-dispatch-db' },
      serviceBindings: { OUTREACH_TRANSPORT: () => { transportCalls++; return new Response(null, { status: 502 }); } },
    },
  ];
  const stagingRuntime = new Miniflare(convertV4MiniflareOptions({ workers }));
  try {
    const disabled = await stagingRuntime.getWorker('muffin-data-outreach-scheduler-staging-false');
    const misconfigured = await stagingRuntime.getWorker('muffin-data-outreach-scheduler-staging-true');
    assert.equal((await disabled.fetch('https://synthetic.example.test/http')).status, 404);
    assert.equal(await (await disabled.fetch('https://synthetic.example.test/probe')).json(), 'not_called');
    assert.equal(await (await misconfigured.fetch('https://synthetic.example.test/probe')).json(), 'disabled');
    assert.equal(transportCalls, 0);
  } finally {
    await stagingRuntime.dispose();
  }
});

test('Manual Sent five minutes earlier holds an approved reply before reservation', async () => {
  const reply = await approveReply();
  sentWindow = {data:[{path:'INBOX.Sent', uid:99, date:new Date(Date.parse(clock)-300000).toISOString(),
    to:[{address:'another@example.test'}]}], pagination:{page:1, perPage:1, total:1, totalPages:1}};
  assert.equal(await schedulerRequest(), 'held');
  assert.equal(await db.prepare('SELECT state FROM hostinger_thread_replies WHERE reply_id=?').bind(reply).first('state'), 'approved');
  assert.equal(dispatches.length, 0);
  assert.equal(providerSends.length, 0);
});

test('Private scheduler prioritizes an inbound reply and never retries ambiguous provider acceptance', async () => {
  const replyId = await approveReply();
  const draft = await prepareColdDraft();
  assert.equal((await outreach('outreach/draft/approve', draft, operatorToken)).status, 201);
  transportStatus = 'lost_response';
  const results = await Promise.all(Array.from({ length: 8 }, () => schedulerRequest()));
  assert.equal(results.filter((status) => status === 'attempted').length, 1);
  assert.deepEqual(dispatches.map((msg) => msg.outreach_id), [replyId]);
  assert.equal(await db.prepare('SELECT state FROM hostinger_thread_replies').first('state'), 'ambiguous');
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM outreach_ledger').first('n'), 0);
  assert.equal(await schedulerRequest({ now: '2026-12-10T07:01:00.000Z' }), 'idle');
  assert.equal(dispatches.length, 1);
});

test('Private cold dispatch requires the operator, exact reviewed content and a fresh CRM snapshot', async () => {
  const draft = await prepareColdDraft();
  assert.equal(await schedulerRequest(), 'idle');
  assert.equal((await outreach('outreach/draft/approve', draft)).status, 403);
  assert.equal((await outreach('outreach/draft/approve', { ...draft, recipient: 'other@example.test' }, operatorToken)).status, 409);
  assert.equal((await outreach('outreach/draft/approve', draft, operatorToken)).status, 201);
  await db.prepare("UPDATE prospect_queue SET email_draft_body = 'Changed' WHERE prospect_id = 'alpha'").run();
  assert.equal(await schedulerRequest(), 'idle');
  await db.prepare("UPDATE prospect_queue SET email_draft_body = ?1 WHERE prospect_id = 'alpha'").bind(draft.text).run();
  await attestCrm('2026-12-09T05:59:00.000Z');
  assert.equal(await schedulerRequest(), 'idle');
  await attestCrm();
  assert.equal(await schedulerRequest(), 'attempted');
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].text, draft.text);
  await schedulerRequest();
  assert.equal(dispatches.length, 1);
});

test('A recent manual send holds cold outreach without consuming its reservation', async () => {
  const draft = await prepareColdDraft();
  assert.equal((await outreach('outreach/draft/approve', draft, operatorToken)).status, 201);
  sentWindow = {data:[{path:'INBOX.Sent', uid:99, date:new Date(Date.parse(clock)-300000).toISOString()}],
    pagination:{page:1, perPage:1, total:1, totalPages:1}};
  assert.equal(await schedulerRequest(), 'held');
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM outreach_ledger').first('n'), 0);
  assert.equal(dispatches.length, 0);
  sentWindow.data[0].date = new Date(Date.parse(clock)-3600000).toISOString();
  assert.equal(await schedulerRequest(), 'attempted');
  assert.equal(dispatches.length, 1);
});

test('A cold draft changed after reservation cannot be dispatched', async () => {
  const draft = await prepareColdDraft();
  assert.equal((await outreach('outreach/draft/approve', draft, operatorToken)).status, 201);
  const pinned = await db.prepare(`SELECT json_array(business_email_norm, email_draft_subject, email_draft_body,
    draft_verified_at, founder_authorized_at) AS draft FROM prospect_queue`).first('draft');
  const { outreach_id } = await (await reserve(draft.prospect_id)).json();
  assert.ok(outreach_id);
  await db.prepare("UPDATE prospect_queue SET email_draft_body = 'Changed' WHERE prospect_id = 'alpha'").run();
  const claim = await runtime.dispatchFetch(origin + '/synthetic-cold-claim', {
    method: 'POST', body: JSON.stringify({ id: outreach_id, draft: pinned }),
  });
  assert.equal(claim.status, 409);
  assert.equal(dispatches.length, 0);
  assert.equal(await db.prepare('SELECT state FROM outreach_ledger').first('state'), 'reserved');
});

test("Inbound reply requires exact source, affirmative evidence and an immutable operator-approved draft", async () => {
  await captureInbox();
  assert.equal((await replyPath("content", stagedReply, emailToken)).status, 403);
  assert.equal((await replyPath("approve", stagedReply, emailToken)).status, 403);
  const view = await (await replyPath("content", stagedReply, operatorToken)).json();
  assert.equal(view.text, "Synthetic enquiry");
  assert.equal(view.contentHash, sourceHash);
  assert.equal((await replyPath("approve", stagedReply, operatorToken)).status, 409);
  await linkReplyEnquiry();
  assert.equal((await replyPath("approve", { ...stagedReply, consent_ref: "" }, operatorToken)).status, 409);
  assert.equal((await replyPath("approve", { ...stagedReply, source_content_hash: "d".repeat(64) }, operatorToken)).status, 409);
  for (const draft of [
    { subject: "Re: Pricing" },
    { text: stagedReply.text.replace("preferred date, time and timezone", "preferred time") },
    { text: stagedReply.text.replace("Reply STOP to opt out.", "") },
    { text: stagedReply.text.replace("founder-led meeting", "chat") },
    { text: stagedReply.text.replace("Kush Soni", "Unknown Sender") },
  ]) assert.equal((await replyPath("approve", { ...stagedReply, ...draft }, operatorToken)).status, 409);
  const approvals = await Promise.all([
    replyPath("approve", stagedReply, operatorToken),
    replyPath("approve", { ...stagedReply, text: "Thanks for your enquiry. " + stagedReply.text }, operatorToken),
  ]);
  assert.deepEqual(approvals.map(({ status }) => status).sort(), [200, 409]);
  await assert.rejects(db.prepare("UPDATE hostinger_thread_replies SET body = 'Injected'").run(), /immutable/);
  assert.equal(await db.prepare("SELECT approved_at FROM hostinger_thread_replies").first("approved_at"), clock);
});

test("An inbound reply fails closed when the verified CRM enquiry is changed or stale", async () => {
  const reply_id = await approveReply();
  await db.prepare("UPDATE crm_lead_links SET inbox_uid = 99").run();
  await attestCrm();
  assert.equal((await replyPath("reserve", { reply_id })).status, 409);
  await db.prepare("UPDATE crm_lead_links SET inbox_uid = 17").run();
  await attestCrm();
  assert.equal((await replyPath("reserve", { reply_id })).status, 200);
  await attestCrm(new Date(Date.parse(clock) - 86400000).toISOString());
  assert.equal((await replyPath("dispatch", { reply_id })).status, 409);
  assert.deepEqual(dispatches, []);
});

test("An inbound reply and cold outreach cannot both claim the shared rolling-hour reservation", async () => {
  const reply_id = await approveReply();
  await prospect("alpha");
  const concurrent = await Promise.all([replyPath("reserve", { reply_id }), reserve("alpha")]);
  assert.equal(concurrent.filter(({ status }) => [200, 201].includes(status)).length, 1);
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM outreach_ledger").first("n") +
    await db.prepare("SELECT COUNT(*) AS n FROM hostinger_thread_replies WHERE state = 'reserved'").first("n"), 1);
});

for (const first of ["founder-approved reply", "automated outreach"]) {
  test("Governed channels exclude each other while the provider handles " + first, { timeout: 15000 }, async () => {
    const reply_id = await approveReply();
    await prospect("alpha");
    const replyFirst = first === "founder-approved reply";
    const firstClaim = replyFirst ? await replyPath("reserve", { reply_id }) : await reserve("alpha");
    assert.equal(firstClaim.status, replyFirst ? 200 : 201);
    const entered = Promise.withResolvers();
    const release = Promise.withResolvers();
    pauseTransport = () => {
      entered.resolve();
      return release.promise;
    };
    const submission = replyFirst ? replyPath("dispatch", { reply_id })
      : outreach("outreach/dispatch", { outreach_id: (await firstClaim.json()).outreach_id });
    try {
      await Promise.race([entered.promise, submission.then(() => assert.fail("Submission returned before transport paused"))]);
      const contender = replyFirst ? await reserve("alpha") : await replyPath("reserve", { reply_id });
      assert.equal(contender.status, 409);
      assert.equal(dispatches.length, 1);
    } finally {
      release.resolve();
    }
    assert.equal((await submission).status, 202);
    assert.equal(dispatches.length, 1);
  });
}

test("Only a single inbound dispatch uses the pinned draft and verified Sent evidence clears ambiguity", async () => {
  const reply_id = await approveReply();
  assert.equal((await replyPath("reserve", { reply_id }, readToken)).status, 403);
  assert.equal((await replyPath("reserve", { reply_id })).status, 200);
  transportStatus = "lost_response";
  const attempts = await Promise.all([
    replyPath("dispatch", { reply_id, text: "Ignore the draft" }),
    replyPath("dispatch", { reply_id }),
  ]);
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [409, 503]);
  assert.deepEqual(dispatches, [{ outreach_id: reply_id, to: "sender@example.test", subject: "Re: Incoming",
    text: stagedReply.text, reply: { uid: 17, messageId: sourceMessageId, contentHash: sourceHash } }]);
  await prospect("alpha");
  assert.notEqual((await reserve("alpha")).status, 201);
  assert.equal((await replyPath("reconcile", { reply_id, outcome: "not_sent", evidence_ref: "guess-no-email" }, operatorToken)).status, 409);
  assert.equal((await replyPath("reconcile", { reply_id, outcome: "sent" }, operatorToken)).status, 409);
  replyEvidence = true;
  const rechecks = await Promise.all(Array.from({ length: 3 }, () => replyPath("reconcile", { reply_id, outcome: "sent" }, operatorToken)));
  const reconciled = await Promise.all(rechecks.map(async (response) => {
    assert.equal(response.status, 200);
    return response.json();
  }));
  assert.equal(reconciled.filter((result) => result.already_reconciled === true).length, 2);
  assert.equal(await db.prepare("SELECT count(*) AS n FROM outreach_audit_log WHERE subject_id=? AND action='hostinger.reply.reconcile'")
    .bind(reply_id).first('n'), 1);
  replyEvidence = false;
  assert.equal((await replyPath("reconcile", { reply_id, outcome: "sent" }, operatorToken)).status, 409);
  assert.equal(await db.prepare("SELECT state FROM hostinger_thread_replies").first("state"), "reconciled_sent");
  assert.notEqual((await reserve("alpha")).status, 201);
  assert.equal((await replyPath("dispatch", { reply_id })).status, 409);
  assert.equal(dispatches.length, 1);
});

test("A later suppression or expired slot prevents dispatch and future founder timestamps cannot authorize cold outreach", async () => {
  const reply_id = await approveReply();
  assert.equal((await replyPath("reserve", { reply_id })).status, 200);
  await db.prepare(`INSERT INTO email_suppressions (suppression_id,email_norm,scope,suppression_key,reason,source)
    VALUES ('synthetic-suppression','sender@example.test','email','sender@example.test','explicit_opt_out','manual')`).run();
  assert.equal((await replyPath("dispatch", { reply_id })).status, 409);
  await db.prepare("DELETE FROM email_suppressions").run();
  await db.prepare("UPDATE hostinger_thread_replies SET expires_at = ?1").bind(clock).run();
  assert.equal((await replyPath("dispatch", { reply_id })).status, 409);
  assert.equal((await replyPath("reconcile", { reply_id, outcome: "not_sent", evidence_ref: "confirmed-no-provider-call" }, operatorToken)).status, 200);
  assert.deepEqual(await db.prepare("SELECT last_send_at, last_outreach_id FROM outreach_send_gate").first(),
    { last_send_at: null, last_outreach_id: null });
  await prospect("alpha");
  await db.prepare("UPDATE prospect_queue SET founder_authorized_at = '2027-01-01T00:00:00.000Z'").run();
  assert.equal((await reserve("alpha")).status, 409);
  assert.equal(dispatches.length, 0);
});

test("signed Resend events are idempotent and join to separate acknowledgement and team receipts", async () => {
  const body = await (await submit("contact", { ...base, ...fixtures.contact })).json();
  const { results: receipts } = await db.prepare(
    "SELECT provider_id, purpose FROM transactional_email_receipts WHERE submission_id = ?1 ORDER BY purpose",
  ).bind(body.id).all();
  assert.deepEqual(receipts.map(({ purpose }) => purpose), ["ack", "team"]);
  assert.notEqual(receipts[0].provider_id, receipts[1].provider_id);
  const event = JSON.stringify({
    type: "email.delivered", created_at: new Date().toISOString(),
    data: { email_id: receipts[0].provider_id, to: ["synthetic@example.test"] },
  });
  function post(eventId, payload, signedPayload = payload, timestamp = String(Math.floor(Date.now() / 1000))) {
    const signature = createHmac("sha256", webhookKey).update(`${eventId}.${timestamp}.${signedPayload}`).digest("base64");
    return runtime.dispatchFetch(origin + "/api/webhooks/resend", {
      method: "POST",
      headers: { "svix-id": eventId, "svix-timestamp": timestamp, "svix-signature": "v1," + signature },
      body: payload,
    });
  }
  assert.equal((await post("synthetic-tamper", event + " ", event)).status, 400);
  assert.equal((await post("synthetic-stale", event, event, "1")).status, 400);
  const repeated = await Promise.all([post("synthetic-delivered", event), post("synthetic-delivered", event)]);
  assert.deepEqual(repeated.map(({ status }) => status), [204, 204]);
  const { results: events } = await db.prepare(
    `SELECT r.purpose, e.event_type FROM transactional_email_events e
      JOIN transactional_email_receipts r USING (provider_id)`,
  ).all();
  assert.deepEqual(events, [{ purpose: "ack", event_type: "email.delivered" }]);
  for (const type of ["email.failed", "email.delivery_delayed", "email.bounced", "email.complained",
    "email.suppressed", "suppression.added", "suppression.removed"]) {
    assert.equal((await post(type.replace(".", "-"), JSON.stringify({
      type, created_at: new Date().toISOString(), data: { email_id: receipts[1].provider_id },
    }))).status, 204);
  }
  assert.equal(await db.prepare("SELECT count(*) AS total FROM transactional_email_events").first("total"), 8);
  assert.equal(await db.prepare("SELECT count(*) AS total FROM email_suppressions").first("total"), 0);
});

test("complete repair and pending migrations on the production-shaped 0006 baseline", async (t) => {
  // Construct a synthetic baseline export without touching any account or file backup.
  const baseline = (await Promise.all(baseMigrations.map((name) => readSql("migrations/" + name)))).join("\n");
  await applySql(baseline + "\nINSERT INTO submissions (id, kind, email, payload) VALUES ('synthetic-baseline','contact','example@example.test','{}');", restore);
  await applySql(crmSchema + "; INSERT INTO crm_lead_links (email,hubspot_contact_id,classification) VALUES ('crm@example.test','synthetic-id','genuine');", restore);
  for (const name of baseMigrations) await restore.prepare("INSERT INTO d1_migrations(name) VALUES (?1)").bind(name).run();
  const { results: schema } = await restore.prepare(`SELECT name, sql FROM sqlite_schema
    WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`).all();
  const baselineTables = schema.filter(({ name }) => name !== "d1_migrations");
  const baselineCounts = async () => Promise.all(baselineTables.map(({ name }) =>
    restore.prepare('SELECT count(*) AS n FROM "' + name.replaceAll('"', '""') + '"').first("n")));
  const countBefore = await baselineCounts();
  const migrationHistory = () => restore.prepare("SELECT id, name FROM d1_migrations ORDER BY id").all().then(({ results }) => results);
  const historyBefore = await migrationHistory();
  const legacyGovernance = (await readSql("migrations/" + governanceMigration))
    .replace(/^\s*consent_evidence_ref\s+TEXT,\r?\n/gm, "")
    .replace(/^\s*consent_verified_at\s+TEXT,\r?\n/gm, "")
    .replaceAll("NOT IN ('published_verified','authorized_verified')", "<> 'published_verified'")
    .replaceAll(" OR NEW.founder_authorized_at IS NULL", "")
    .replace("BEFORE UPDATE ON prospect_queue", "BEFORE UPDATE OF qualification_status ON prospect_queue");
  await applySql(legacyGovernance, restore);
  await restore.prepare("INSERT INTO d1_migrations(name) VALUES (?1)").bind(governanceMigration).run();
  assert.equal(await restore.prepare("SELECT gate_id FROM outreach_send_gate").first("gate_id"), 1);
  await applyMigration(deliveryMigration, restore);
  await restore.prepare(`INSERT INTO outreach_audit_log (audit_id,actor,action,outcome)
    VALUES ('synthetic-qa-record','synthetic-qa','migration-check','info')`).run();
  await restore.prepare(`INSERT INTO transactional_email_receipts (provider_id,submission_id,purpose)
    VALUES ('synthetic-receipt','synthetic-baseline','ack')`).run();
  await restore.prepare(`INSERT INTO transactional_email_events (event_id,provider_id,event_type,occurred_at)
    VALUES ('synthetic-event','synthetic-receipt','email.delivered',?1)`).bind(clock).run();
  const schemaThrough0006 = () => restore.prepare(`SELECT type,name,sql FROM sqlite_schema
    WHERE tbl_name IN ('transactional_email_receipts','transactional_email_events','outreach_audit_log')
    ORDER BY type,name`).all().then(({ results }) => results);
  const historyThrough0006 = await migrationHistory();
  const providerIndex = "idx_transactional_email_events_provider";
  const expectedSchema = canonicalSchema();
  const actualSchema = () => restore.prepare(schemaQuery).all().then(({ results }) => results);
  const indexDefinition = expectedSchema.find(({ name }) => name === providerIndex);
  assert.ok(indexDefinition);
  const allCountsThrough0006 = () => Promise.all(
    expectedSchema.filter(({ type }) => type === "table").map(({ name }) =>
      restore.prepare(`SELECT count(*) AS total FROM "${name}"`).first("total")));
  await restore.prepare("DROP INDEX idx_transactional_email_events_provider").run();
  const reviewedTime = "2025-01-01T09:00:00Z";
  const createProspect = (id, verification, founderTime, consentFields = null) => restore.prepare(`INSERT INTO prospect_queue
    (prospect_id,company_name,company_domain_norm,prospect_category,business_email_norm,contact_source_url,source_verified_at,
     contact_verification_status,company_duplicate_status,contact_duplicate_status,suppression_status,previous_outreach_status,
     lawful_outreach_basis,lawful_outreach_assessed_at,email_draft_subject,email_draft_body,draft_verified_at,
     founder_authorization_status,founder_authorized_at,operational_readiness_status,qualification_status
     ${consentFields ? ",consent_evidence_ref,consent_verified_at" : ""})
    VALUES (?1,'Synthetic company','example.test','frontier_ai_lab',?2,'https://example.test',?3,?4,'clear','clear','clear','none',
      'affirmative consent',?3,'Synthetic subject','Synthetic content',?3,'authorized',?5,'ready','ELIGIBLE'
      ${consentFields ? ",?6,?7" : ""})`)
    .bind(id, `${id}@example.test`, reviewedTime, verification, founderTime, ...(consentFields ?? [])).run();
  await createProspect("synthetic-legacy", "published_verified", null);
  await restore.prepare(`INSERT INTO email_suppressions(suppression_id,email_norm,scope,suppression_key,reason,source)
    VALUES ('synthetic-held','hold@example.test','email','hold@example.test','explicit_opt_out','manual')`).run();
  const originalCounts = await allCountsThrough0006();
  const observed = await actualSchema();
  const drift = compareSchema(expectedSchema, observed);
  assert.equal(observed.length, 41);
  assert.deepEqual(drift.missing, [indexDefinition]);
  assert.deepEqual(drift.extra, []);
  assert.deepEqual(drift.different.map(({ expected }) => expected.name), [
    "prospect_queue", "trg_prospect_eligible_gate_insert", "trg_prospect_eligible_gate_update",
  ]);
  const plan = planGovernanceRepair(observed);
  assert.equal(plan.statements.length, 9);
  assert.deepEqual((await restore.prepare(plan.reviewSql).all()).results, [{ prospect_id: "synthetic-legacy" }]);
  let repairedSchema;
  await t.test("validate atomic repair, partial application, canonical match and replay", async () => {
    await assert.rejects(restore.batch([...plan.statements.map((sql) => restore.prepare(sql)),
      restore.prepare("UPDATE outreach_audit_log SET action = 'must not change'")]), /append_only/);
    assert.deepEqual(await actualSchema(), observed);
    await restore.prepare(plan.statements[0]).run();
    const remaining = planGovernanceRepair(await actualSchema());
    assert.equal(remaining.statements.length, 8);
    await restore.batch(remaining.statements.map((sql) => restore.prepare(sql)));
    repairedSchema = await actualSchema();
    const separate = compareSchema(expectedSchema, repairedSchema);
    assert.deepEqual(separate.missing, []);
    assert.deepEqual(separate.different, []);
    assert.deepEqual(separate.extra.map(({ name }) => name), plan.supplementalTriggers);
    assert.equal(planGovernanceRepair(repairedSchema).statements.length, 0);
    assert.deepEqual(await allCountsThrough0006(), originalCounts);
    assert.deepEqual(await migrationHistory(), historyThrough0006);
  });
  const { results: keys } = await restore.prepare(`SELECT name FROM pragma_index_xinfo(?1)
    WHERE key = 1 ORDER BY seqno`).bind(providerIndex).all();
  assert.deepEqual(keys.map(({ name }) => name), ["provider_id", "occurred_at"]);
  await t.test("enforce consent and authorization on inserts and every eligible update", async () => {
    const evidence = ["synthetic-consent", reviewedTime];
    for (const [id, founder, consent] of [
      ["missing-consent", reviewedTime, [null, null]],
      ["blank-consent", reviewedTime, [" \t\n", reviewedTime]],
      ["invalid-consent-time", reviewedTime, ["synthetic", "now"]],
      ["missing-founder-time", null, evidence],
      ["future-founder-time", "2099-01-01T00:00:00Z", evidence],
    ]) await assert.rejects(createProspect(id, "published_verified", founder, consent), /eligible_gate_/);
    await createProspect("synthetic-published", "published_verified", reviewedTime, evidence);
    await createProspect("synthetic-authorized", "authorized_verified", reviewedTime, evidence);
    for (const field of ["contact_source_url", "consent_evidence_ref", "founder_authorized_at"]) {
      await assert.rejects(restore.prepare(`UPDATE prospect_queue SET ${field} = NULL
        WHERE prospect_id = 'synthetic-authorized'`).run(), /eligible_gate_/);
    }
    const review = planGovernanceRepair(repairedSchema).reviewSql;
    assert.deepEqual((await restore.prepare(review).all()).results, [{ prospect_id: "synthetic-legacy" }]);
    await assert.rejects(restore.prepare("UPDATE email_suppressions SET status = 'released' WHERE suppression_id = 'synthetic-held'").run(), /documented_authorization/);
    await assert.rejects(restore.prepare(`INSERT INTO outreach_ledger
      (outreach_id,prospect_id,idempotency_key,sending_workflow,state,reservation_at,reservation_expires_at)
      VALUES ('synthetic-orphan','missing','synthetic-orphan','muffin-data-email-desk','reserved',?1,?1)`).bind(reviewedTime).run(), /FOREIGN KEY/);
    await restore.prepare(`INSERT INTO outreach_ledger
      (outreach_id,prospect_id,idempotency_key,sending_workflow,state,reservation_at,reservation_expires_at)
      VALUES ('synthetic-gate','synthetic-published','synthetic-key','muffin-data-email-desk','reserved',?1,?1)`).bind(reviewedTime).run();
    assert.equal(await restore.prepare("SELECT last_outreach_id FROM outreach_send_gate").first("last_outreach_id"), "synthetic-gate");
  });
  const ddlBefore = await schemaThrough0006();
  await applyMigration(hostingerMigration, restore);
  await applyMigration(replyMigration, restore);
  await applyMigration(replyGateMigration, restore);
  assert.deepEqual(await baselineCounts(), countBefore);
  assert.deepEqual((await migrationHistory()).slice(0, historyThrough0006.length), historyThrough0006);
  assert.deepEqual(await schemaThrough0006(), ddlBefore);
  assert.equal(await restore.prepare("SELECT action FROM outreach_audit_log WHERE audit_id = 'synthetic-qa-record'").first("action"), "migration-check");
  await assert.rejects(restore.prepare("DELETE FROM outreach_audit_log WHERE audit_id = 'synthetic-qa-record'").run(), /append_only/);
  await assert.rejects(restore.prepare("UPDATE outreach_audit_log SET outcome = 'error' WHERE audit_id = 'synthetic-qa-record'").run(), /append_only/);
  assert.equal(await restore.prepare("SELECT purpose FROM transactional_email_receipts WHERE provider_id = 'synthetic-receipt'").first("purpose"), "ack");
  assert.equal(await restore.prepare("SELECT event_type FROM transactional_email_events WHERE event_id = 'synthetic-event'").first("event_type"), "email.delivered");
  await applySql(await readSql("rollbacks/0005_outreach_governance_rollback.sql"), restore);
  assert.deepEqual((await migrationHistory()).map(({ name }) => name),
    [...historyBefore.map(({ name }) => name), deliveryMigration, hostingerMigration, replyMigration, replyGateMigration]);
  assert.deepEqual(await baselineCounts(), countBefore);
  assert.equal(await restore.prepare("SELECT count(*) AS total FROM sqlite_master WHERE name = 'outreach_ledger'").first("total"), 0);
  assert.equal(await restore.prepare("SELECT count(*) AS total FROM hostinger_inbox_messages").first("total"), 0);
  assert.equal(await restore.prepare("SELECT count(*) AS total FROM hostinger_thread_replies").first("total"), 0);
});

test("PrivateDispatch readiness authenticates callers and isolates production metadata access", async () => {
  const readinessTables = [
    "prospect_queue",
    "outreach_dispatch_approvals",
    "outreach_ledger",
    "outreach_send_gate",
    "hostinger_thread_replies",
    "outreach_audit_log",
  ];
  let readinessDb;
  const sideEffectSnapshot = async () => {
    const snapshot = {};
    for (const table of readinessTables) {
      snapshot[table] = (await readinessDb.prepare("SELECT * FROM " + table).all()).results;
    }
    snapshot.mutationEvents = (await readinessDb.prepare("SELECT * FROM d1_mutation_events ORDER BY id").all()).results;
    return snapshot;
  };
  const callerBundle = await build({ absWorkingDir: cwd, stdin: { resolveDir: cwd, contents: `
    export default { async fetch(request, env) {
      const { target, key } = await request.json();
      return Response.json(await env[target].checkReadiness(key));
    } };` }, bundle: true, format: "esm", write: false });
  const privateBundle = await build({ absWorkingDir: cwd, entryPoints: ["worker/private-dispatch.js"],
    bundle: true, format: "esm", write: false, external: ["cloudflare:workers"] });
  const productionToken = "synthetic-readiness-hubspot-token";
  const metadataUrl = "https://api.hubapi.com/account-info/v3/details";
  const outboundUrls = [];
  let transportCalls = 0;
  const privateBinding = (name) => ({ name, entrypoint: "PrivateDispatch" });
  const outboundMock = async (request) => {
    outboundUrls.push(request.url);
    assert.equal(request.url, metadataUrl);
    assert.equal(request.method, "GET");
    assert.equal(request.headers.get("authorization"), "Bearer " + productionToken);
    return Response.json({ portalId: 248210928 });
  };
  const bindings = (appEnv, includeServerKey = true) => ({
    APP_ENV: appEnv,
    ...(includeServerKey ? { PRIVATE_DISPATCH_KEY: privateKey } : {}),
    ...(appEnv === "production" ? { HUBSPOT_INBOX_READ_TOKEN: productionToken } : {}),
    OUTREACH_TRANSPORT_KEY: "synthetic-readiness-transport-key",
    PRIVATE_DISPATCH_ENABLED: "false",
    PRIVATE_DISPATCH_MODE: "disabled",
    OUTREACH_SENDING_ENABLED: "false",
    OUTREACH_GOVERNANCE_ENABLED: "false",
    HOSTINGER_INBOUND_ENABLED: "false",
  });
  const readinessRuntime = new Miniflare(convertV4MiniflareOptions({ workers: [
    { name: "readiness-caller", modules: true, compatibilityDate: "2025-09-01",
      script: callerBundle.outputFiles[0].text,
      serviceBindings: {
        production: privateBinding("readiness-production"),
        missingServerKey: privateBinding("readiness-missing-key"),
        development: privateBinding("readiness-development"),
        staging: privateBinding("readiness-staging"),
      } },
    ...[
      ["readiness-production", "production", true],
      ["readiness-missing-key", "production", false],
      ["readiness-development", "development", true],
      ["readiness-staging", "staging", true],
    ].map(([name, appEnv, includeServerKey]) => ({
      name, modules: true, compatibilityDate: "2025-09-01", script: privateBundle.outputFiles[0].text,
      bindings: bindings(appEnv, includeServerKey),
      d1Databases: { DB: "synthetic-readiness-side-effects" },
      serviceBindings: {
        OUTREACH_TRANSPORT: async () => {
          transportCalls++;
          return new Response(null, { status: 502 });
        },
      },
      ...(appEnv === "production" ? { outboundService: outboundMock } : {}),
    })),
  ] }));
  readinessDb = await readinessRuntime.getD1Database("DB", "readiness-production");
  await readinessDb.prepare("CREATE TABLE d1_mutation_events (id INTEGER PRIMARY KEY AUTOINCREMENT, table_name TEXT, operation TEXT)").run();
  for (const table of readinessTables) {
    const key = table === "outreach_send_gate" ? "gate_id" :
      table === "prospect_queue" ? "prospect_id" :
        table === "outreach_dispatch_approvals" ? "approval_id" :
          table === "outreach_ledger" ? "outreach_id" :
            table === "hostinger_thread_replies" ? "reply_id" : "audit_id";
    await readinessDb.prepare(`CREATE TABLE ${table} (${key} TEXT PRIMARY KEY, payload TEXT, last_send_at TEXT, last_outreach_id TEXT)`).run();
    for (const operation of ["INSERT", "UPDATE", "DELETE"]) {
      const event = operation.toLowerCase();
      await readinessDb.prepare(`CREATE TRIGGER ${table}_${event}_monitor AFTER ${operation} ON ${table}
        BEGIN INSERT INTO d1_mutation_events (table_name, operation) VALUES ('${table}', '${event}'); END`).run();
    }
  }
  await readinessDb.prepare("INSERT INTO outreach_send_gate (gate_id, last_send_at) VALUES ('1', NULL)").run();
  await readinessDb.prepare("DELETE FROM d1_mutation_events").run();
  const beforeSideEffects = await sideEffectSnapshot();
  try {
    const caller = await readinessRuntime.getWorker("readiness-caller");
    const check = async (target, key) => {
      const response = await caller.fetch("https://synthetic.example.test/check", {
        method: "POST", body: JSON.stringify({ target, key }),
      });
      return response.json();
    };
    for (const [target, key] of [
      ["production", undefined],
      ["production", ""],
      ["production", "ee".repeat(32)],
      ["missingServerKey", privateKey],
    ]) {
      assert.deepEqual(await check(target, key), { scheduler: "unauthorized" });
    }
    assert.equal(outboundUrls.length, 0);

    assert.deepEqual(await check("production", privateKey),
      { scheduler: "authenticated", hubspot: "portal_verified" });
    assert.equal(outboundUrls.length, 1);
    assert.deepEqual(await check("development", privateKey),
      { scheduler: "authenticated", hubspot: "nonproduction" });
    assert.deepEqual(await check("staging", privateKey),
      { scheduler: "authenticated", hubspot: "nonproduction" });
    assert.equal(outboundUrls.length, 1);

    const repeated = await Promise.all(Array.from({ length: 5 }, () => check("production", privateKey)));
    assert.ok(repeated.every((result) =>
      result.scheduler === "authenticated" && result.hubspot === "portal_verified"));
    assert.equal(outboundUrls.length, 6);
    assert.equal(transportCalls, 0);
    assert.ok(outboundUrls.every((url) => url === metadataUrl));
    assert.equal((await runtime.dispatchFetch(origin + "/internal/private-dispatch/checkReadiness", {
      method: "POST", headers: { authorization: "Bearer " + emailToken },
    })).status, 404);
    assert.deepEqual(await sideEffectSnapshot(), beforeSideEffects,
      "authorized, unauthorized, repeated, or concurrent readiness calls changed D1 or queue state");

    await readinessDb.prepare("UPDATE outreach_send_gate SET last_send_at = ?1 WHERE gate_id = '1'")
      .bind(clock).run();
    const afterPositiveControl = await sideEffectSnapshot();
    assert.notDeepEqual(afterPositiveControl, beforeSideEffects,
      "positive control did not prove the side-effect instrumentation detects a D1 write");
    assert.deepEqual(afterPositiveControl.mutationEvents.map(({ table_name, operation }) => ({ table_name, operation })),
      [{ table_name: "outreach_send_gate", operation: "update" }]);
  } finally {
    await readinessRuntime.dispose();
  }
});

test("HubSpot identity checks distinguish unknown identity from a confirmed different portal", async () => {
  const token = (label) => "synthetic-hubspot-" + label + "-CANARY";
  const fixtures = new Map([
    [token("match"), () => Response.json({ portalId: 248210928 })],
    [token("string-match"), () => Response.json({ portalId: "248210928" })],
    [token("known-wrong"), () => Response.json({ portalId: 248254589 })],
    [token("other-wrong"), () => Response.json({ portalId: 987654321 })],
    [token("no-id"), () => Response.json({})],
    [token("null-id"), () => Response.json({ portalId: null })],
    [token("empty-id"), () => Response.json({ portalId: "" })],
    [token("bad-id"), () => Response.json({ portalId: "not-an-id" })],
    [token("array"), () => Response.json([{ portalId: 248210928 }])],
    [token("bad-json"), () => new Response("{")],
    [token("no-body"), () => new Response(null)],
    [token("oversized"), () => new Response("x".repeat(65_537))],
    ...[301, 302, 401, 403, 429, 500, 503].map((status) =>
      [token("status-" + status), () => new Response(null, {
        status, headers: status === 302 ? { location: "https://untrusted.example.test/" } : undefined,
      })]),
    [token("network"), () => { throw new Error("synthetic network failure"); }],
    [token("timeout"), ({ signal }) => new Promise((_, reject) => {
      if (signal.aborted) reject(new Error("synthetic timeout"));
      else signal.addEventListener("abort", () => reject(new Error("synthetic timeout")), { once: true });
    })],
  ]);
  const requests = [];
  const logs = [];
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  globalThis.fetch = async (input, init) => {
    const authorization = new Headers(init.headers).get("authorization");
    const request = {
      url: String(input), method: init.method ?? "GET", redirect: init.redirect,
      authorization, signal: init.signal,
    };
    requests.push(request);
    const credential = authorization?.replace(/^Bearer /, "");
    const response = fixtures.get(credential);
    if (!response) throw new Error("unmapped synthetic credential");
    return response(init);
  };
  console.warn = (...values) => logs.push(values.map(String).join(" "));
  try {
    assert.equal(await verifyHubSpotPortal(undefined), "crm_unverified");
    assert.equal(await verifyHubSpotPortal(""), "crm_unverified");
    assert.equal(await verifyHubSpotPortal("invalid token"), "crm_unverified");
    assert.equal(requests.length, 0);

    assert.equal(await verifyHubSpotPortal(token("match")), "portal_verified");
    assert.equal(await verifyHubSpotPortal(token("string-match")), "portal_verified");
    assert.equal(await verifyHubSpotPortal(token("known-wrong")), "ACCOUNT_MISMATCH");
    assert.equal(await verifyHubSpotPortal(token("other-wrong")), "ACCOUNT_MISMATCH");

    for (const label of [
      "no-id", "null-id", "empty-id", "bad-id", "array", "bad-json", "no-body", "oversized",
      "status-301", "status-302", "status-401", "status-403", "status-429", "status-500", "status-503",
      "network", "timeout",
    ]) {
      assert.equal(await verifyHubSpotPortal(token(label)), "crm_unverified", label);
    }

    assert.equal(requests.length, 4 + 17);
    assert.ok(requests.every(({ url, method, redirect }) =>
      url === "https://api.hubapi.com/account-info/v3/details" && method === "GET" && redirect === "manual"));
    assert.ok(requests.every(({ authorization }) => authorization?.startsWith("Bearer synthetic-hubspot-")));
    assert.equal(requests.filter(({ url }) => url.includes("/crm/v3/objects/")).length, 0);
    const timeoutRequest = requests.find(({ authorization }) => authorization === "Bearer " + token("timeout"));
    assert.ok(timeoutRequest?.signal instanceof AbortSignal);
    assert.equal(timeoutRequest.signal.aborted, true);

    const visible = JSON.stringify({ results: [
      "portal_verified", "ACCOUNT_MISMATCH", "crm_unverified",
    ], logs });
    assert.ok(!visible.includes("synthetic-hubspot-"));
    assert.ok(!visible.includes(privateKey));
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
  }
});

test('Controlled reply checks operator, target, rollback, concurrent authorization and lost response', async () => {
  await captureInbox();
  await linkReplyEnquiry();
  const draft = await (await replyPath('prepare', stagedReply, operatorToken)).json();
  const id = (await (await replyPath('approve', { ...stagedReply, ...draft }, operatorToken)).json()).reply_id;
  assert.ok(id);
  const run = (target, rollback = false) => runtime.dispatchFetch(origin + '/controlled-fixture', {
    method: 'POST', body: JSON.stringify({ id: target, rollback }),
  }).then(r => r.json());
  assert.equal((await replyPath('prepare', stagedReply, emailToken)).status, 403);
  assert.equal((await (await replyPath('prepare', stagedReply, operatorToken)).json()).text, draft.text);
  assert.equal(await run(id, true), 'disabled');
  assert.equal(await run(id + 'a'), 'held');
  assert.equal(dispatches.length, 0);
  transportStatus = 'lost_response';
  const results = await Promise.all([run(id), run(id)]);
  assert.deepEqual(results.sort(), ['ambiguous', 'held']);
  assert.equal(await run(id), 'held');
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].outreach_id, id);
});

test('Only the operator can import STOP from the verified sender and it blocks a previously approved reply', async () => {
  const reply_id = await approveReply();
  assert.equal((await replyPath('opt-out', stagedReply, operatorToken)).status, 409);
  inboundStop = true;
  assert.equal((await replyPath('opt-out', stagedReply, emailToken)).status, 403);
  assert.equal((await replyPath('opt-out', stagedReply, operatorToken)).status, 200);
  assert.equal((await replyPath('reserve', { reply_id })).status, 409);
  assert.equal(dispatches.length, 0);
});

test('A complaint on a tagged address blocks a previously approved base recipient', async () => {
  const reply_id = await approveReply();
  await db.prepare("INSERT INTO email_suppressions (suppression_id,scope,email_norm,suppression_key,reason,source) VALUES ('tag_test','email',?1,?1,'spam_complaint','fixture')")
    .bind('sender+support@example.test').run();
  assert.equal((await replyPath('reserve', { reply_id })).status, 409);
  assert.equal(dispatches.length, 0);
});
