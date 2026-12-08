import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, test } from "node:test";
import { unstable_splitSqlQuery } from "wrangler";
import { base, fixtures } from "./submission-fixtures.js";

const require = createRequire(import.meta.url);
const requireWrangler = createRequire(require.resolve("wrangler"));
const { Miniflare, convertV4MiniflareOptions } = requireWrangler("miniflare");
const { build } = requireWrangler("esbuild");
const origin = "https://www.muffindata.online";
const baseMigrations = ["0001_init.sql", "0002_contact.sql", "0003_quotes.sql", "0004_submissions.sql"];
const governanceMigration = "0005_outreach_governance.sql";
const deliveryMigration = "0006_transactional_email_delivery.sql";
const cwd = fileURLToPath(new URL("../", import.meta.url));
const clock = "2026-12-10T06:00:00.000Z";
const emailToken = "synthetic-email-test-token";
const readToken = "synthetic-read-test-token";
const execToken = "synthetic-exec-test-token";
const operatorToken = "synthetic-operator-test-token";
const webhookKey = Buffer.alloc(32, 7);
let runtime;
let db;
let restore;
let notifications;
let dispatches;
let transportStatus;
let rejectNotifications;

async function applySql(sql, target = db) {
  await target.batch(unstable_splitSqlQuery(sql).map((statement) => target.prepare(statement)));
}

const readSql = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
async function applyMigration(name, target = db) {
  await applySql(await readSql("migrations/" + name), target);
  await target.prepare("INSERT INTO d1_migrations(name) VALUES (?1)").bind(name).run();
}

before(async () => {
  const bundled = await build({
    absWorkingDir: cwd,
    stdin: {
      resolveDir: cwd, loader: "js",
      contents: `
        import worker from './worker/index.js';
        import { handleInternalRequest } from './worker/internal-routes.js';
        export default {
          fetch(request, env) {
            const path = new URL(request.url).pathname;
            if (path.startsWith('/internal/') && path !== '/internal/outreach/status') {
              return handleInternalRequest(request, env, () => '${clock}');
            }
            if (env.DB && path.startsWith('/api/submissions/') && request.headers.has('x-test-db-down')) {
              return worker.fetch(request, { ...env, DB: undefined });
            }
            return worker.fetch(request, env);
          },
        };`,
    },
    bundle: true, format: "esm", write: false,
  });
  runtime = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: bundled.outputFiles[0].text,
    compatibilityDate: "2026-11-26",
    d1Databases: { DB: "synthetic-test-db", RESTORE: "synthetic-restore-db" },
    bindings: {
      APP_ENV: "production", RESEND_API_KEY: "test-only-value",
      MAIL_FROM: "sender@example.test", MAIL_TO: "team@example.test",
      OUTREACH_GOVERNANCE_ENABLED: "true", OUTREACH_SENDING_ENABLED: "true",
      INTERNAL_TOKEN_EMAIL_DESK: emailToken, INTERNAL_TOKEN_COMMERCIAL_DESK: readToken,
      INTERNAL_TOKEN_EXEC_REPORT: execToken, INTERNAL_TOKEN_OUTREACH_OPERATOR: operatorToken,
      RESEND_DELIVERY_TRACKING_ENABLED: "true", RESEND_WEBHOOK_SECRET: "whsec_" + webhookKey.toString("base64"),
    },
    outboundService: async (request) => {
      assert.equal(request.url, "https://api.resend.com/emails");
      assert.equal(request.method, "POST");
      assert.equal(request.headers.get("authorization"), "Bearer test-only-value");
      notifications.push({ idempotencyKey: request.headers.get("idempotency-key"), ...(await request.json()) });
      return Response.json({ id: "synthetic-" + crypto.randomUUID() }, { status: rejectNotifications ? 503 : 200 });
    },
    serviceBindings: {
      OUTREACH_TRANSPORT: async (request) => {
        dispatches.push(await request.json());
        if (transportStatus === "lost_response") return new Response(null, { status: 502 });
        return Response.json({ status: transportStatus, reference: "synthetic-provider-receipt" });
      },
    },
  }));
  db = await runtime.getD1Database("DB");
  restore = await runtime.getD1Database("RESTORE");
  for (const target of [db, restore]) {
    await applySql("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT UNIQUE)", target);
  }
  for (const name of [...baseMigrations, governanceMigration, deliveryMigration]) await applyMigration(name);
  await applySql("CREATE TABLE crm_lead_links (email TEXT PRIMARY KEY, hubspot_contact_id TEXT NOT NULL)");
});

after(async () => runtime?.dispose());
beforeEach(async () => {
  notifications = [];
  dispatches = [];
  transportStatus = "accepted";
  rejectNotifications = false;
  await applySql(`DELETE FROM transactional_email_receipts;
    DELETE FROM transactional_email_events;
    DELETE FROM submissions;
    DELETE FROM outreach_ledger;
    DELETE FROM prospect_queue;
    DELETE FROM crm_lead_links;
    DELETE FROM internal_rate_limit;
    UPDATE outreach_send_gate SET last_send_at = NULL, last_outreach_id = NULL;`);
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
    headers: { "content-type": "application/json", authorization: "Bearer " + token },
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
    previous_outreach_status, lawful_outreach_basis, lawful_outreach_assessed_at, qualification_status,
    email_draft_subject, email_draft_body, draft_verified_at, founder_authorization_status,
    founder_authorized_at, operational_readiness_status
  ) VALUES (?1, 'Synthetic prospect', ?2, ?3, 'ai_training_data_buyer',
    ?4, ?5, 'published_verified', 'clear', 'clear', 'clear', 'none', ?6, ?5, 'ELIGIBLE',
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
  assert.deepEqual(approvals.map(({ status }) => status).sort(), [201, 409, 409],
    JSON.stringify(await Promise.all(approvals.map((approval) => approval.clone().json()))));
  const { outreach_id } = await approvals.find(({ status }) => status === 201).json();
  const winner = await db.prepare("SELECT prospect_id FROM outreach_ledger WHERE outreach_id = ?1").bind(outreach_id).first("prospect_id");
  for (const token of [readToken, execToken, operatorToken]) {
    assert.equal((await outreach("outreach/dispatch", { outreach_id }, token)).status, 403);
  }
  assert.equal((await outreach("outreach/outcome", { outreach_id, state: "reconciled_not_sent", provider_ref: "synthetic-ref" })).status, 403);
  const result = await Promise.all([1, 2].map(() =>
    outreach("outreach/dispatch", { outreach_id, to: "unapproved@example.test", text: "unapproved" })));
  assert.deepEqual(result.map(({ status }) => status).sort(), [202, 409],
    JSON.stringify(await Promise.all(result.map((response) => response.clone().json()))));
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
    assert.deepEqual(row, { state: ledgerState, error_detail: ledgerState === "failed" ? providerStatus : null });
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

test("an isolated synthetic backup restores before the rehearsal of migration and rollback", async () => {
  // Construct a synthetic baseline export without touching any account or file backup.
  const baseline = (await Promise.all(baseMigrations.map((name) => readSql("migrations/" + name)))).join("\n");
  await applySql(baseline + "\nINSERT INTO submissions (id, kind, email, payload) VALUES ('synthetic-baseline','contact','example@example.test','{}');", restore);
  for (const name of baseMigrations) await restore.prepare("INSERT INTO d1_migrations(name) VALUES (?1)").bind(name).run();
  const query = "SELECT id, kind, email_notified FROM submissions WHERE id = 'synthetic-baseline'";
  const snapshot = await restore.prepare(query).first();
  assert.deepEqual(snapshot, { id: "synthetic-baseline", kind: "contact", email_notified: 0 });
  await applyMigration(governanceMigration, restore);
  assert.equal(await restore.prepare("SELECT gate_id FROM outreach_send_gate").first("gate_id"), 1);
  await applySql(await readSql("rollbacks/0005_outreach_governance_rollback.sql"), restore);
  assert.deepEqual((await restore.prepare("SELECT name FROM d1_migrations ORDER BY id").all()).results.map(({ name }) => name), baseMigrations);
  assert.deepEqual(await restore.prepare(query).first(), snapshot);
  assert.equal(await restore.prepare("SELECT count(*) AS total FROM sqlite_master WHERE name = 'outreach_ledger'").first("total"), 0);
});
