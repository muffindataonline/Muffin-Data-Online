import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { canonicalRedirect, CANONICAL_ORIGIN } from "../shared/canonical";
import { REDIRECTS } from "../shared/redirects";
import worker from "../worker/index.js";

const R = (u) => canonicalRedirect(new URL(u));
const W = CANONICAL_ORIGIN;

describe("canonical URL policy (https + www, one hop)", () => {
  it("preferred origin is https://www.muffindata.online", () => expect(W).toBe("https://www.muffindata.online"));
  it("canonical URLs are not redirected", () => {
    expect(R(`${W}/`)).toBeNull();
    expect(R(`${W}/sell-your-data`)).toBeNull();
    expect(R(`${W}/sell-your-data?industry=Healthcare%20%26%20medical`)).toBeNull();
    expect(R(`${W}/industries/healthcare`)).toBeNull();
  });
  it("http, apex and http-apex go to https://www in ONE hop, path + query preserved", () => {
    for (const o of ["http://muffindata.online", "http://www.muffindata.online", "https://muffindata.online"]) {
      expect(R(`${o}/`)).toBe(`${W}/`);
      expect(R(`${o}/industries/human-resources`)).toBe(`${W}/industries/human-resources`);
      expect(R(`${o}/get-a-data-evaluation?industry=Finance%2C%20accounting%20%26%20insurance`)).toBe(`${W}/get-a-data-evaluation?industry=Finance%2C%20accounting%20%26%20insurance`);
      expect(R(`${o}/contact?topic=privacy`)).toBe(`${W}/contact?topic=privacy`);
    }
  });
  it("the target is never itself redirected (no chains, no loops)", () => {
    const samples = ["http://muffindata.online/insights/", "https://muffindata.online/get-a-quote?stage=operating", "http://www.muffindata.online/trust/", ...Object.keys(REDIRECTS).map((k) => `http://muffindata.online${k}/?utm_source=x`)];
    samples.forEach((u) => { const t = R(u); expect(t).toBeTruthy(); expect(R(t)).toBeNull(); });
  });
  it("trailing slashes are removed in the same hop", () => {
    expect(R(`${W}/sell-your-data/`)).toBe(`${W}/sell-your-data`);
    expect(R("http://muffindata.online/insights/data-rights-before-you-sell/")).toBe(`${W}/insights/data-rights-before-you-sell`);
  });
  it("retired pages go straight to the replacement and drop meaningless params", () => {
    expect(R("https://muffindata.online/get-a-quote?stage=operating")).toBe(`${W}/sell-your-data`);
    expect(R(`${W}/get-a-quote?stage=closing&utm_source=mail`)).toBe(`${W}/sell-your-data?utm_source=mail`);
    expect(R("http://www.muffindata.online/calculator?industry=Healthcare%20%26%20medical")).toBe(`${W}/get-a-data-evaluation?industry=Healthcare+%26+medical`);
  });
  it("file-style page URLs 301 to the clean URL in the same hop (no 307, no chain)", () => {
    expect(R(`${W}/about/index.html`)).toBe(`${W}/about`);
    expect(R(`${W}/index.html`)).toBe(`${W}/`);
    expect(R(`${W}/about.html`)).toBe(`${W}/about`);
    expect(R("http://muffindata.online/industries/manufacturing/index.html?utm_source=x")).toBe(`${W}/industries/manufacturing?utm_source=x`);
    expect(R("https://muffindata.online/data-buying-companies-canada/index.html")).toBe(`${W}/data-buying-companies`);
    expect(R("https://muffindata.online/data-buying-companies-usa/index.html")).toBe(`${W}/data-buying-companies-usa`);
    expect(R(`${W}/404.html`)).toBe(`${W}/404`);
  });
  it("the restored US guide is served, not redirected; merged regions still 301 to the hub", () => {
    expect(R(`${W}/data-buying-companies-usa`)).toBeNull();
    expect(R("http://muffindata.online/data-buying-companies-usa?utm_source=gsc")).toBe(`${W}/data-buying-companies-usa?utm_source=gsc`);
    ["canada", "north-america", "worldwide"].forEach((r) => expect(R(`${W}/data-buying-companies-${r}`)).toBe(`${W}/data-buying-companies`));
  });
  it("API requests are never redirected (POST must not become GET)", () => {
    expect(R("https://muffindata.online/api/submissions/sell")).toBeNull();
  });
  it("preview/local hosts are not sent to production", () => {
    expect(R("http://localhost:8787/sell-your-data")).toBeNull();
    expect(R("http://localhost:8787/get-a-quote")).toBe("http://localhost:8787/sell-your-data");
  });
});

describe("worker applies the policy before serving assets", () => {
  const env = { APP_ENV: "production", ASSETS: { fetch: () => new Response("asset", { status: 200 }) } };
  it("301s apex/http with a Location header", async () => {
    const res = await worker.fetch(new Request("http://muffindata.online/industries/healthcare"), env);
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe(`${W}/industries/healthcare`);
  });
  it("answers /404 with a real 404 status (no soft 404)", async () => {
    const res = await worker.fetch(new Request(`${W}/404`), env);
    expect(res.status).toBe(404);
  });
  it("serves canonical URLs (incl. form-parameter URLs) directly", async () => {
    const res = await worker.fetch(new Request(`${W}/sell-your-data?industry=Other`), env);
    expect(res.status).toBe(200);
  });
});

describe("built output (run after npm run build)", () => {
  const dist = join(__dirname, "../dist");
  const built = existsSync(join(dist, "sitemap.xml"));
  it.skipIf(!built)("sitemap: only https://www, no params, no redirects, no duplicates", () => {
    const locs = [...readFileSync(join(dist, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(40);
    expect(new Set(locs).size).toBe(locs.length);
    locs.forEach((l) => { expect(l.startsWith(`${W}/`)).toBe(true); expect(l).not.toContain("?"); expect(R(l)).toBeNull(); });
  });
  it.skipIf(!built)("every page: exactly one self-referencing www canonical; no ?param internal links", () => {
    const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
    walk(dist).filter((f) => f.endsWith("index.html")).forEach((f) => {
      const html = readFileSync(f, "utf8");
      const path = "/" + f.slice(dist.length + 1).replace(/\\/g, "/").replace(/\/?index\.html$/, "");
      const can = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
      expect(can, f).toEqual([W + (path === "/" ? "/" : path)]);
      expect(html).not.toMatch(/href="\/[^"]*\?/);
      expect(html).not.toContain('href="https://muffindata.online');
    });
  });
  it.skipIf(!built)("robots.txt points to the www sitemap and does not block pages", () => {
    const r = readFileSync(join(dist, "robots.txt"), "utf8");
    expect(r).toContain(`Sitemap: ${W}/sitemap.xml`);
    expect(r.match(/^Disallow:.*$/gm)).toEqual(["Disallow: /api/"]);
  });
  it.skipIf(!built)("404 page is noindex with no canonical", () => {
    const h = readFileSync(join(dist, "404.html"), "utf8");
    expect(h).toContain('content="noindex,follow"');
    expect(h).not.toContain('rel="canonical"');
  });
});

describe("shared structured data (same generator for prerender and client navigation)", async () => {
  const { buildSchemas, ogType } = await import("../shared/structured-data.js");
  const { PAGES: ALL } = await import("../src/content/pages.js");
  const faqCats = (await import("../src/content/faqs.json")).default;
  const opts = { site: "https://www.muffindata.online", email: "hello@muffindata.online", faqCats };
  const at = (path) => ALL.find((p) => p.path === path);
  it("every indexable page gets a WebPage with a stable @id, and only the home page gets Organization/WebSite", () => {
    for (const p of ALL.filter((x) => !x.noindex)) {
      const s = buildSchemas(p, opts);
      expect(s[0]["@type"]).toBe("WebPage");
      expect(s[0]["@id"]).toBe(`${opts.site}${p.path === "/" ? "/" : p.path}#webpage`);
      expect(s.some((o) => o["@type"] === "Organization")).toBe(p.path === "/");
    }
  });
  it("articles get Article schema with dateModified and og:type article; guides get FAQPage from their own FAQs", () => {
    const art = at("/insights/how-to-sell-your-company-data");
    const a = buildSchemas(art, opts).find((o) => o["@type"] === "Article");
    expect(a.dateModified).toBe(art.updated || art.date);
    expect(ogType(art)).toBe("article");
    const usa = at("/data-buying-companies-usa");
    const f = buildSchemas(usa, opts).find((o) => o["@type"] === "FAQPage");
    expect(f.mainEntity.length).toBe(usa.faqs.length);
    expect(ogType(usa)).toBe("website");
  });
  it("noindex pages (404) get no structured data", () => {
    expect(buildSchemas({ path: "/404", noindex: true, title: "x", description: "y" }, opts)).toEqual([]);
  });
});
