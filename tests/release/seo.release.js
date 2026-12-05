/**
 * Required SEO release checks. Compares the COMPLETE expected inventory (derived
 * from src/routes.js and src/content/pages.js — never a hard-coded count) with
 * the generated dist/ output. Fails if dist/ is missing, stale or inconsistent.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PAGES } from "@/content/pages.js";
import { ROUTES } from "@/routes";
import { REDIRECTS } from "../../shared/redirects";
import { canonicalRedirect, CANONICAL_ORIGIN as W } from "../../shared/canonical";

const dist = join(__dirname, "../../dist");
const abs = (p) => W + (p === "/" ? "/" : p);
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pathOf = (file) => "/" + file.slice(dist.length + 1).replace(/\\/g, "/").replace(/\/?index\.html$/, "");
const unesc = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const body = (html) => html.split('<div id="root">')[1] ?? "";

const INDEXABLE = PAGES.filter((p) => !p.noindex);
let html = {}; // path → prerendered HTML
let sitemap = "";

beforeAll(() => {
  if (!existsSync(join(dist, "sitemap.xml")) || !existsSync(join(dist, "index.html")))
    throw new Error("dist/ is missing — run `npm run build` before the release checks (npm run verify:release does both).");
  for (const f of walk(dist).filter((f) => f.endsWith(".html") && !f.endsWith("404.html"))) html[pathOf(f)] = readFileSync(f, "utf8");
  sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
});

describe("route inventory", () => {
  it("router routes and page metadata describe exactly the same pages", () => {
    const routes = ["/", ...ROUTES.map((r) => r.path)].sort();
    const meta = PAGES.map((p) => p.path).sort();
    expect(new Set(meta).size, "duplicate page metadata").toBe(meta.length);
    expect(meta).toEqual(routes);
  });
  it("no active page is also a redirect source", () => {
    PAGES.forEach((p) => expect(REDIRECTS[p.path], p.path).toBeUndefined());
  });
});

describe("build is complete and current (stale-build detection)", () => {
  it("every page in the metadata has generated HTML", () => {
    PAGES.forEach((p) => expect(html[p.path], `missing dist HTML for ${p.path}`).toBeTruthy());
  });
  it("no orphaned or retired HTML remains in dist/", () => {
    const known = new Set(PAGES.map((p) => p.path));
    Object.keys(html).forEach((p) => expect(known.has(p), `stale HTML in dist: ${p}`).toBe(true));
  });
  it("generated titles and descriptions match the current source", () => {
    PAGES.forEach((p) => {
      const h = html[p.path];
      expect(unesc(h.match(/<title>([^<]*)<\/title>/)[1]), p.path).toBe(p.title);
      expect(unesc(h.match(/<meta name="description" content="([^"]*)"/)[1]), p.path).toBe(p.description);
    });
  });
});

describe("sitemap.xml", () => {
  const locs = () => [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  it("is well-formed sitemap XML", () => {
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap.trim().endsWith("</urlset>")).toBe(true);
    expect((sitemap.match(/<url>/g) || []).length).toBe((sitemap.match(/<\/url>/g) || []).length);
    expect((sitemap.match(/<url>/g) || []).length).toBe(locs().length);
    expect(sitemap).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/);
  });
  it("equals the indexable page inventory exactly", () => {
    expect([...locs()].sort()).toEqual(INDEXABLE.map((p) => abs(p.path)).sort());
  });
  it("contains only canonical, non-redirecting, parameter-free, unique URLs", () => {
    const l = locs();
    expect(new Set(l).size).toBe(l.length);
    l.forEach((u) => {
      expect(u.startsWith(`${W}/`), u).toBe(true);
      expect(u, u).not.toMatch(/[?#]/);
      expect(canonicalRedirect(new URL(u)), u).toBeNull();
      expect(u).not.toMatch(/\/404$/);
    });
  });
  it("lastmod values are real dates, not in the future, and come from page metadata", () => {
    const today = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10); // latest calendar date anywhere (UTC+14), so a site edited in IST is not flagged by a UTC build machine
    for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)) {
      const page = INDEXABLE.find((p) => abs(p.path) === m[1]);
      const expected = page.updated || page.date;
      expect(m[2], m[1]).toBe(expected);
      if (m[2]) { expect(m[2]).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(m[2] <= today, m[1]).toBe(true); }
    }
  });
});

describe("robots.txt and 404 page", () => {
  it("robots.txt allows pages, blocks only /api/, points to the www sitemap", () => {
    const r = readFileSync(join(dist, "robots.txt"), "utf8");
    expect(r).toContain(`Sitemap: ${W}/sitemap.xml`);
    expect(r.match(/^Disallow:.*$/gm)).toEqual(["Disallow: /api/"]);
  });
  it("404 page is noindex with no canonical and is not in the sitemap", () => {
    const h = readFileSync(join(dist, "404.html"), "utf8");
    expect(h).toContain('content="noindex,follow"');
    expect(h).not.toContain('rel="canonical"');
  });
});

describe("every generated page", () => {
  it("indexable pages: exactly one self-referencing canonical and index robots", () => {
    INDEXABLE.forEach((p) => {
      const h = html[p.path];
      expect([...h.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]), p.path).toEqual([abs(p.path)]);
      expect(h).toContain('name="robots" content="index,follow');
      expect(h.match(/<meta property="og:url" content="([^"]+)"/)[1], p.path).toBe(abs(p.path));
    });
  });
  it("titles and descriptions are unique", () => {
    const t = INDEXABLE.map((p) => p.title), d = INDEXABLE.map((p) => p.description);
    expect(new Set(t).size).toBe(t.length);
    expect(new Set(d).size).toBe(d.length);
  });
  it("exactly one non-empty H1 in the prerendered body", () => {
    INDEXABLE.forEach((p) => {
      const h1s = [...body(html[p.path]).matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
      expect(h1s.length, p.path).toBe(1);
      expect(h1s[0].length, p.path).toBeGreaterThan(5);
    });
  });
  it("all JSON-LD parses and every page declares its WebPage with a stable @id", () => {
    INDEXABLE.forEach((p) => {
      const blocks = [...html[p.path].matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      const types = blocks.flatMap((b) => [].concat(b["@graph"] || b)).map((n) => n["@type"]);
      expect(types, p.path).toContain("WebPage");
      const wp = blocks.flatMap((b) => [].concat(b["@graph"] || b)).find((n) => n["@type"] === "WebPage");
      expect(wp["@id"]).toBe(`${abs(p.path)}#webpage`);
    });
  });
  it("internal links resolve to active pages — no broken, retired or parameter links", () => {
    const known = new Set(PAGES.map((p) => p.path));
    for (const [p, h] of Object.entries(html)) {
      for (const [, href] of body(h).matchAll(/href="(\/[^"#]*)(?:#[^"]*)?"/g)) {
        if (/^\/(assets|favicon|logo|icon|apple-touch|og-image|site\.webmanifest|sitemap\.xml|robots\.txt|js-flag|gtm-init|f10b85)/.test(href)) continue;
        expect(href, `${p} links to ${href}`).not.toContain("?");
        const clean = href.length > 1 ? href.replace(/\/$/, "") : href;
        expect(REDIRECTS[clean], `${p} links to retired ${href}`).toBeUndefined();
        expect(known.has(clean), `${p} has broken link ${href}`).toBe(true);
      }
    }
  });
  it("no indexable page is orphaned (each is linked from another page)", () => {
    const linked = new Set();
    for (const [p, h] of Object.entries(html))
      for (const [, href] of body(h).matchAll(/href="(\/[^"#?]*)/g)) if (href !== p) linked.add(href.length > 1 ? href.replace(/\/$/, "") : href);
    INDEXABLE.filter((p) => p.path !== "/").forEach((p) => expect(linked.has(p.path), `orphan: ${p.path}`).toBe(true));
  });
});

describe("structured data parity", () => {
  it("each page's static JSON-LD and og:type equal what the client sets on navigation (shared generator)", async () => {
    const { buildSchemas, ogType } = await import("../../shared/structured-data.js");
    const faqCats = JSON.parse(readFileSync(join(__dirname, "../../src/content/faqs.json"), "utf8"));
    for (const p of INDEXABLE) {
      const h = html[p.path === "/" ? "/" : p.path];
      const statics = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      expect(statics, p.path).toEqual(buildSchemas(p, { site: W, email: "hello@muffindata.online", faqCats }));
      expect(h.match(/og:type" content="([^"]+)/)[1], p.path).toBe(ogType(p));
    }
  });
});
