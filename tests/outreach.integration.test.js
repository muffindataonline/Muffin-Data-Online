import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../worker/index.js";
import { ShimD1 } from "./d1-shim.mjs";
import * as opts from "../shared/options.js";
import { COUNTRIES } from "../shared/countries.js";

const base = {
  fullName: "Synthetic Tester", email: "tester@example.test", company: "Fixture Co",
  organisation: "Fixture Co", phone: "+12025550123", country: COUNTRIES[0], consent: true,
  description: "Synthetic records only, used to exercise the form validation and storage path.",
  industry: opts.INDUSTRY_OPTIONS[0], volume: "100 synthetic rows",
};
const fixtures = {
  sell: {
    designation: "Test lead", employees: opts.EMPLOYEE_BANDS[0], yearsInOperation: opts.YEARS_IN_OPERATION[0],
    dataTypes: [opts.DATA_CATEGORIES[0]], dateRange: "2025", formats: [opts.DATA_FORMATS[0]],
    updateFrequency: opts.UPDATE_FREQUENCY[0], generationMethod: "Synthetic fixture generator",
    ownsData: opts.OWNERSHIP[0], authorityToSell: opts.AUTHORITY[0], personalInfo: opts.YES_NO_UNSURE[0],
    confidentialThirdParty: opts.YES_NO_UNSURE[0], previouslyLicensed: opts.PRIOR_LICENSING[0],
    contractualRestrictions: opts.YES_NO_UNSURE[0], availableExclusively: opts.YES_NO_UNSURE[0],
    exclusivityInterest: opts.EXCLUSIVITY_INTEREST[0], commercialArrangement: opts.COMMERCIAL_ARRANGEMENTS[0],
    submissionTerms: true,
  },
  evaluation: {
    dataCategory: opts.DATA_CATEGORIES[0], period: "2025", format: opts.DATA_FORMATS[0],
    rightsConfirmation: opts.RIGHTS_CONFIRMATION[0], existingLicensing: opts.EXISTING_LICENSING[0],
    preferredContact: opts.CONTACT_METHODS[0],
  },
  partner: {
    contactPerson: "Synthetic Tester", partnerCategory: opts.PARTNER_CATEGORIES[0],
    sourcingCapability: "Generated synthetic fixtures", modalities: [opts.MODALITIES[0]],
    consentRightsProcesses: "No personal or confidential data",
  },
  "ai-developer": {
    modalities: [opts.MODALITIES[0]], requirements: "Synthetic example, without any real dataset requirements.",
    timeline: opts.AI_TIMELINES[0], licensingModel: opts.AI_LICENSING_MODELS[0],
  },
  contact: { topic: opts.CONTACT_TOPICS[0], message: "Isolated synthetic contact submission." },
};

const migrations = ["0001_init.sql", "0002_contact.sql", "0003_quotes.sql", "0004_submissions.sql"];
const migrate = (name) => readFileSync(new URL("../migrations/" + name, import.meta.url), "utf8");
const governance = "0005_outreach_governance.sql";
let db;
let network;
beforeEach(() => {
  db = new ShimD1();
  for (const name of migrations) db.exec(migrate(name));
  network = vi.fn(() => { throw new Error("Test attempted network egress"); });
  vi.stubGlobal("fetch", network);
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
        const env = { DB: db, APP_ENV: environment, RESEND_API_KEY: "synthetic-test-value", MAIL_FROM: "sender@example.test", MAIL_TO: "team@example.test" };
        const response = await worker.fetch(request("/api/submissions/" + kind, host, { ...base, ...values }), env);
        expect(response.status).toBe(201);
        expect(await response.json()).toMatchObject({ ok: true, emailed: false });
        expect(db.prepare("SELECT kind, email_notified FROM submissions").first()).toEqual({ kind, email_notified: 0 });
        expect(network).not.toHaveBeenCalled();
      });
    }
  }

  it("accepts exactly six concurrent submissions per hashed IP", async () => {
    const env = { DB: db, APP_ENV: "staging" };
    const requests = Array.from({ length: 12 }, () => worker.fetch(request("/api/submissions/contact", "staging.muffindata.online", { ...base, ...fixtures.contact }), env));
    const responses = await Promise.all(requests);
    expect(responses.filter((response) => response.status === 201)).toHaveLength(6);
    expect(responses.filter((response) => response.status === 429)).toHaveLength(6);
    expect(db.prepare("SELECT COUNT(*) AS n FROM submissions").first().n).toBe(6);
    expect(network).not.toHaveBeenCalled();
  });

  it("keeps all four legacy endpoints retired and the health endpoint available", async () => {
    const env = { DB: db, APP_ENV: "staging" };
    const host = "staging.muffindata.online";
    for (const route of ["quotes", "referrals", "contact", "calculator"]) {
      expect((await worker.fetch(request("/api/" + route, host, {}), env)).status).toBe(410);
    }
    expect((await worker.fetch(request("/api/health", host), env)).status).toBe(200);
    expect(network).not.toHaveBeenCalled();
  });
});

describe("governance Worker wiring", () => {
  it("authenticates on HTTPS apex and www without redirecting bearer requests", async () => {
    db.exec(migrate(governance));
    const env = { DB: db, OUTREACH_GOVERNANCE_ENABLED: "true", INTERNAL_TOKEN_EXEC_REPORT: "synthetic-read-token" };
    for (const host of ["muffindata.online", "www.muffindata.online"]) {
      const req = new Request("https://" + host + "/internal/outreach/status", {
        headers: { authorization: "Bearer synthetic-read-token" },
      });
      const response = await worker.fetch(req, env);
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
      expect(await response.json()).toMatchObject({ ok: true });
    }
    expect((await worker.fetch(request("/internal/outreach/status", "www.muffindata.online"), env)).status).toBe(401);
    expect((await worker.fetch(request("/internal/outreach/status", "www.muffindata.online"), { DB: db })).status).toBe(404);
    expect(network).not.toHaveBeenCalled();
  });

  it("applies and rolls back the new schema over the real repository migrations", async () => {
    const deployed = await worker.fetch(request("/api/submissions/contact", "staging.muffindata.online", { ...base, ...fixtures.contact }), { DB: db, APP_ENV: "staging" });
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
