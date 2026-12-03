import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { analyticsConfigured, track, EVENTS, FORM_GROUP } from "../src/lib/analytics";
import { FORMS } from "../shared/schemas";

const root = join(__dirname, "..");
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const src = walk(join(root, "src")).filter((f) => /\.(jsx?|mjs)$/.test(f));

describe("GA4 analytics & consent", () => {
  it("is off when no Measurement ID is configured", () => {
    expect(analyticsConfigured()).toBe(false);
    expect(track("page_view", { page_path: "/" })).toBe(false);
  });
  it("no Measurement ID is hardcoded anywhere in the source", () => {
    src.forEach((f) => expect(readFileSync(f, "utf8"), f).not.toMatch(/["'`]G-[A-Z0-9]{6,}["'`]/));
    expect(readFileSync(join(root, "index.html"), "utf8")).not.toMatch(/googletagmanager|gtag\(/);
  });
  it("the Google tag is injected in exactly one place", () => {
    const hits = src.filter((f) => readFileSync(f, "utf8").includes("googletagmanager.com/gtag/js"));
    expect(hits.map((f) => f.slice(root.length + 1).replace(/\\/g, "/"))).toEqual(["src/lib/analytics.js"]);
  });
  it("only whitelisted event names exist, and none mention personal data", () => {
    EVENTS.forEach((e) => expect(e).toMatch(/^[a-z_]+$/));
    expect(EVENTS.join(" ")).not.toMatch(/email_address|name|phone/);
  });
  it("only non-personal parameters can ever be sent", () => {
    const code = readFileSync(join(root, "src/lib/analytics.js"), "utf8");
    const allowed = code.match(/ALLOWED_PARAMS = new Set\(\[([^\]]+)\]\)/)[1];
    expect(allowed).not.toMatch(/email|name|phone|company|description|message|organisation/i);
  });
  it("every form is tagged for start tracking and mapped to a group", () => {
    Object.keys(FORMS).forEach((kind) => {
      expect(FORM_GROUP[kind]).toBeDefined();
      expect(src.some((f) => readFileSync(f, "utf8").includes(`data-form="${kind}"`)), kind).toBe(true);
    });
  });
  it("form submit tracking passes only the form kind", () => {
    const hook = readFileSync(join(root, "src/hooks/useSubmission.js"), "utf8");
    expect(hook).toMatch(/trackFormSubmit\(kind\)/);
    expect(hook).not.toMatch(/track\w*\(.*data/);
  });
  it("consent defaults to denied and advertising is never granted", () => {
    const code = readFileSync(join(root, "src/lib/analytics.js"), "utf8");
    expect(code).toMatch(/"consent", "default", \{ analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" \}/);
    expect(code).not.toMatch(/ad_storage: "granted"|ad_user_data: "granted"|ad_personalization: "granted"/);
  });
  it("the Content-Security-Policy allows the Google tag but nothing else new", () => {
    const h = readFileSync(join(root, "public/_headers"), "utf8");
    expect(h).toMatch(/script-src 'self' https:\/\/www\.googletagmanager\.com;/);
    expect(h).not.toMatch(/unsafe-eval|doubleclick|facebook|connect\.facebook/);
  });
});
