import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import actualWorker from "../worker/index.js";
import { ShimD1 } from "./d1-shim.mjs";
import { base, fixtures } from "./submission-fixtures.js";
import { accessFetch, accessTestBindings, withAccessAssertion } from "./access-fixture.mjs";

const worker = { fetch: async (request, env) => actualWorker.fetch(await withAccessAssertion(request), env) };

const migrations = ["0001_init.sql", "0002_contact.sql", "0003_quotes.sql", "0004_submissions.sql"];
const migrate = (name) => readFileSync(new URL("../migrations/" + name, import.meta.url), "utf8");
const governance = "0005_outreach_governance.sql";
let db;
let network;
beforeEach(() => {
  db = new ShimD1();
  for (const name of migrations) db.exec(migrate(name));
  network = vi.fn(() => { throw new Error("Test attempted network egress"); });
  vi.stubGlobal("fetch", accessFetch(network));
});
afterEach(() => {
  db.close();
  vi.unstubAllGlobals();
});

function request(path, host, body) {
  return new Request("https://" + host + path, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.10" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe("isolated development and staging forms", () => {
  for (const [environment, host] of [["development", "dev.muffindata.online"], ["staging", "staging.muffindata.online"]]) {
    for (const [kind, values] of Object.entries(fixtures)) {
      it(environment + " stores " + kind + " without email even with a configured key", async () => {
        const env = { DB: db, ...accessTestBindings, APP_ENV: environment, RESEND_API_KEY: "synthetic-test-value", MAIL_FROM: "sender@example.test", MAIL_TO: "team@example.test" };
        const response = await worker.fetch(request("/api/submissions/" + kind, host, { ...base, ...values }), env);
        expect(response.status).toBe(201);
        expect(await response.json()).toMatchObject({ ok: true, emailed: false });
        expect(db.prepare("SELECT kind, email_notified FROM submissions").first()).toEqual({ kind, email_notified: 0 });
        expect(network).not.toHaveBeenCalled();
      });
    }
  }

  it("accepts exactly six concurrent submissions per hashed IP", async () => {
    const env = { DB: db, ...accessTestBindings, APP_ENV: "staging" };
    const requests = Array.from({ length: 12 }, (_, i) => worker.fetch(request("/api/submissions/contact", "staging.muffindata.online", {
      ...base, ...fixtures.contact, message: `Isolated synthetic submission ${i}.`,
    }), env));
    const responses = await Promise.all(requests);
    expect(responses.filter((response) => response.status === 201)).toHaveLength(6);
    expect(responses.filter((response) => response.status === 429)).toHaveLength(6);
    expect(db.prepare("SELECT COUNT(*) AS n FROM submissions").first().n).toBe(6);
    expect(network).not.toHaveBeenCalled();
  });

  it("keeps all four legacy endpoints retired and the health endpoint available", async () => {
    const env = { DB: db, ...accessTestBindings, APP_ENV: "staging" };
    const host = "staging.muffindata.online";
    for (const route of ["quotes", "referrals", "contact", "calculator"]) {
      expect((await worker.fetch(request("/api/" + route, host, {}), env)).status).toBe(410);
    }
    expect((await worker.fetch(request("/api/health", host), env)).status).toBe(200);
    expect(network).not.toHaveBeenCalled();
  });
});

describe("governance Worker wiring", () => {
  it("rejects raw workflow bearer requests and gates the canonical gateway", async () => {
    db.exec(migrate(governance));
    const env = { DB: db, APP_ENV: "production", OUTREACH_GOVERNANCE_ENABLED: "true", INTERNAL_TOKEN_EXEC_REPORT: "synthetic-read-token" };
    for (const host of ["muffindata.online", "www.muffindata.online"]) {
      const req = new Request("https://" + host + "/internal/outreach/status", {
        headers: { authorization: "Bearer synthetic-read-token" },
      });
      const response = await worker.fetch(req, env);
      expect(response.status).toBe(404);
      expect(response.headers.get("location")).toBeNull();
    }
    expect((await worker.fetch(request("/internal/workflow/outreach/status", "www.muffindata.online"), env)).status).toBe(401);
    expect((await worker.fetch(request("/internal/workflow/outreach/status", "www.muffindata.online"), { DB: db, APP_ENV: "production" })).status).toBe(404);
    expect(network).not.toHaveBeenCalled();
  });

  it("applies and rolls back the new schema over the real repository migrations", async () => {
    const deployed = await worker.fetch(request("/api/submissions/contact", "staging.muffindata.online", { ...base, ...fixtures.contact }), { DB: db, ...accessTestBindings, APP_ENV: "staging" });
    expect(deployed.status).toBe(201);
    db.exec("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT UNIQUE)");
    const track = db.prepare("INSERT INTO d1_migrations(name) VALUES (?1)");
    for (const name of [...migrations, "0005_outreach_governance_keep.sql"]) track.bind(name).run();
    const schema = () => db.prepare("SELECT name, sql FROM sqlite_master ORDER BY name").all().results;
    const before = schema();
    const row = db.prepare("SELECT * FROM submissions").first();
    db.exec(migrate(governance));
    db.exec(migrate(governance));
    track.bind(governance).run();
    expect(db.prepare("SELECT gate_id FROM outreach_send_gate").first().gate_id).toBe(1);
    expect(db.prepare("SELECT * FROM submissions").first()).toEqual(row);
    db.exec(readFileSync(new URL("../rollbacks/" + governance.replace(".sql", "_rollback.sql"), import.meta.url), "utf8"));
    expect(schema()).toEqual(before);
    expect(db.prepare("SELECT name FROM d1_migrations ORDER BY id").all().results.map(r => r.name)).toEqual([...migrations, "0005_outreach_governance_keep.sql"]);
    expect(db.prepare("SELECT * FROM submissions").first()).toEqual(row);
  });
});

describe("transactional forms with commercial dispatch disabled", () => {
  for (const [kind, values] of Object.entries(fixtures)) {
    it("stores " + kind + " and sends only team and acknowledgement requests", async () => {
      network.mockImplementation(async () => Response.json({id: crypto.randomUUID()}));
      const env = { DB: db, APP_ENV: "production", RESEND_API_KEY: "synthetic-test-value",
        MAIL_FROM: "sender@example.test", MAIL_TO: "team@example.test",
        PRIVATE_DISPATCH_ENABLED: "false", OUTREACH_SENDING_ENABLED: "false" };
      const res = await worker.fetch(request("/api/submissions/" + kind, "www.muffindata.online",
        { ...base, ...values }), env);
      expect(res.status).toBe(201);
      expect((await res.json()).emailed).toBe(true);
      expect(db.prepare("SELECT kind, email_notified FROM submissions").first()).toEqual({kind, email_notified: 1});
      expect(network).toHaveBeenCalledTimes(2);
      const recipients = network.mock.calls.map(([url, init]) => {
        expect(url).toBe("https://api.resend.com/emails");
        expect(init.method).toBe("POST");
        return JSON.parse(init.body).to;
      });
      expect(recipients).toEqual(expect.arrayContaining([[env.MAIL_TO], [base.email]]));
    });
  }
});
