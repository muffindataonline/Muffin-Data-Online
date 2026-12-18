/**
 * One build, three Workers (docs/DEPLOYMENT.md): production must behave exactly as before;
 * development and staging must never email, never be indexed, never redirect to production,
 * and never load Google Analytics.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import actualWorker, { appEnv } from "../worker/index.js";
import { accessFetch, accessTestBindings, withAccessAssertion } from "./access-fixture.mjs";

const worker = { fetch: async (request, env) => actualWorker.fetch(await withAccessAssertion(request), env) };

const contact = { fullName: "CI Test", email: "ci@example.com", topic: "Data partnership", message: "Pipeline environment test message.", consent: true };

function makeEnv(vars = {}) {
  const inserts = [];
  return {
    inserts,
    APP_ENV: "production",
    ...accessTestBindings,
    MAIL_FROM: "Muffin Data <noreply@muffindata.online>",
    MAIL_TO: "hello@muffindata.online",
    RESEND_API_KEY: "re_test_key",
    ...vars,
    ASSETS: { fetch: async (req) => new Response(`asset ${new URL(req.url).pathname}`, { headers: { "Content-Type": "text/html" } }) },
    DB: {
      prepare: (sql) => ({
        bind: (...args) => ({
          first: async () => ({ n: 0 }),
          run: async () => { if (sql.startsWith("INSERT")) inserts.push(args); return { meta: { changes: 1 } }; },
        }),
      }),
    },
  };
}
const post = (url, body, origin) =>
  new Request(url, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) } });

let mail;
beforeEach(() => {
  mail = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", accessFetch(mail));
});
afterEach(() => vi.unstubAllGlobals());

describe("environment detection", () => {
  it("requires the configured environment to match the host, with a local development default", () => {
    expect(appEnv({ APP_ENV: "development" }, "x.workers.dev")).toBeNull();
    expect(appEnv({ APP_ENV: "staging" }, "localhost")).toBeNull();
    expect(appEnv({}, "dev.muffindata.online")).toBeNull();
    expect(appEnv({}, "staging.muffindata.online")).toBeNull();
    expect(appEnv({ APP_ENV: "production" }, "www.muffindata.online")).toBe("production");
    expect(appEnv({}, "localhost")).toBe("development");
  });

  it("rejects invalid, mismatched and unknown hosts before storage or email", async () => {
    for (const [host, APP_ENV] of [
      ["x.workers.dev", "production"], ["www.muffindata.online", "invalid"],
      ["www.muffindata.online", undefined], ["staging.muffindata.online", "production"],
      ["www.muffindata.online", "staging"],
    ]) {
      const env = makeEnv({ APP_ENV });
      const response = await worker.fetch(post(`https://${host}/api/submissions/contact`, contact), env);
      expect(response.status).toBe(421);
      expect(env.inserts).toHaveLength(0);
    }
    expect(mail).not.toHaveBeenCalled();
  });
});

describe("production", () => {
  it("http / apex / trailing slash 301 to https://www.muffindata.online in one hop", async () => {
    for (const u of ["http://muffindata.online/about", "https://muffindata.online/about", "http://www.muffindata.online/about/"]) {
      const r = await worker.fetch(new Request(u), makeEnv());
      expect(r.status, u).toBe(301);
      expect(r.headers.get("Location"), u).toBe("https://www.muffindata.online/about");
    }
  });
  it("pages are served without noindex", async () => {
    const r = await worker.fetch(new Request("https://www.muffindata.online/about"), makeEnv());
    expect(r.status).toBe(200);
    expect(r.headers.get("X-Robots-Tag")).toBeNull();
    expect(await r.text()).toBe("asset /about");
  });
  it("robots.txt comes from dist", async () => {
    expect(await (await worker.fetch(new Request("https://www.muffindata.online/robots.txt"), makeEnv())).text()).toBe("asset /robots.txt");
  });
  it("a form submission is stored and emailed (team + acknowledgement)", async () => {
    const env = makeEnv();
    const r = await worker.fetch(post("https://www.muffindata.online/api/submissions/contact", contact, "https://www.muffindata.online"), env);
    expect(r.status).toBe(201);
    expect((await r.json()).emailed).toBe(true);
    expect(env.inserts).toHaveLength(1);
    expect(mail).toHaveBeenCalledTimes(2);
  });
});

for (const [name, host] of [["development", "dev.muffindata.online"], ["staging", "staging.muffindata.online"]]) {
  describe(name, () => {
    const vars = { APP_ENV: name };
    it("stays on its own host (https enforced), never redirects to production", async () => {
      const ok = await worker.fetch(new Request(`https://${host}/about`), makeEnv(vars));
      expect(ok.status).toBe(200);
      const http = await worker.fetch(new Request(`http://${host}/about?a=1`), makeEnv(vars));
      expect(http.status).toBe(301);
      expect(http.headers.get("Location")).toBe(`https://${host}/about?a=1`);
      const slash = await worker.fetch(new Request(`https://${host}/about/`), makeEnv(vars));
      expect(slash.headers.get("Location")).toBe(`https://${host}/about`);
    });
    it("every response is noindex and labelled", async () => {
      for (const p of ["/", "/api/health"]) {
        const r = await worker.fetch(new Request(`https://${host}${p}`), makeEnv(vars));
        expect(r.headers.get("X-Robots-Tag"), p).toBe("noindex, nofollow");
        expect(r.headers.get("X-MuffinData-Env"), p).toBe(name);
      }
    });
    it("robots.txt disallows everything", async () => {
      expect(await (await worker.fetch(new Request(`https://${host}/robots.txt`), makeEnv(vars))).text()).toBe("User-agent: *\nDisallow: /\n");
    });
    it("form submissions are stored in its own DB but never emailed, even if a key were set", async () => {
      const env = makeEnv(vars);
      const r = await worker.fetch(post(`https://${host}/api/submissions/contact`, contact, `https://${host}`), env);
      expect(r.status).toBe(201);
      expect((await r.json()).emailed).toBe(false);
      expect(env.inserts).toHaveLength(1);
      expect(mail).not.toHaveBeenCalled();
    });
    it("rejects posts from the production origin", async () => {
      const env = makeEnv({ ...vars, ALLOWED_ORIGINS: `https://${host}` });
      const r = await worker.fetch(post(`https://${host}/api/submissions/contact`, contact, "https://evil.example"), env);
      expect(r.status).toBe(403);
    });
    it("blocks sensitive endpoints when flags and credentials are accidentally present", async () => {
      const transport = vi.fn();
      const env = makeEnv({ ...vars, OUTREACH_GOVERNANCE_ENABLED: "true", OUTREACH_SENDING_ENABLED: "true",
        OUTREACH_TRANSPORT: { fetch: transport }, RESEND_DELIVERY_TRACKING_ENABLED: "true",
        INTERNAL_TOKEN_EMAIL_DESK: "synthetic-role", RESEND_WEBHOOK_SECRET: "synthetic-signer" });
      for (const path of ["/internal/workflow/outreach/dispatch", "/internal/outreach/outcome", "/api/webhooks/resend"]) {
        expect((await worker.fetch(post(`https://${host}${path}`, {}), env)).status).toBe(404);
      }
      expect(transport).not.toHaveBeenCalled();
      expect(mail).not.toHaveBeenCalled();
    });
  });
}

describe("Google Analytics only on the production hosts", () => {
  const load = async (hostname) => {
    vi.resetModules();
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123456");
    const appended = [];
    const store = {};
    vi.stubGlobal("window", { location: { hostname, origin: `https://${hostname}` }, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, dispatchEvent() {} });
    vi.stubGlobal("document", { cookie: "", title: "t", head: { appendChild: (el) => appended.push(el) }, getElementById: () => null, createElement: () => ({}) });
    const ga = await import("../src/lib/analytics.js");
    ga.setConsent(true);
    vi.unstubAllEnvs();
    return { appended, onProd: ga.onProductionHost() };
  };
  it("loads after consent on www.muffindata.online", async () => {
    const { appended, onProd } = await load("www.muffindata.online");
    expect(onProd).toBe(true);
    expect(appended).toHaveLength(1);
  });
  for (const host of ["dev.muffindata.online", "staging.muffindata.online", "localhost"]) {
    it(`never loads on ${host}, even after consent`, async () => {
      const { appended, onProd } = await load(host);
      expect(onProd).toBe(false);
      expect(appended).toHaveLength(0);
    });
  }
});
