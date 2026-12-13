/**
 * Muffin Data — Cloudflare Worker
 * ---------------------------------------------------------------------------
 *  • Serves the prerendered React site from ./dist (Workers Static Assets)
 *  • 301-redirects http, apex, trailing-slash and retired URLs to the canonical
 *    https://www.muffindata.online URL in one hop (shared/canonical.js)
 *  • POST /api/submissions/:kind  kind = sell | evaluation | partner | ai-developer | contact
 *        → validate (shared Zod schema), store in D1 only
 *  • GET  /api/health
 *  • Any other /api/* path (incl. retired calculator/quote endpoints) → 410 Gone
 *
 *  Security: same-origin check, JSON-only, body size limit, honeypot field,
 *  per-IP rate limiting (hashed IPs), server-side validation shared with the
 *  front end, parameterised SQL.
 */
import { FORMS } from "../shared/schemas";
import { canonicalRedirect, SITE_HOSTS } from "../shared/canonical";

import { handleInternalRequest } from "./internal-routes.js";
import { receiveResendEvent } from "./resend-events.js";
import { handleStagingEmailDeskStatus, handleWorkflowGateway, STAGING_EMAIL_DESK_STATUS_PATH } from "./workflow-gateway.js";
import { receiveHostingerEvent } from "./hostinger-intake.js";

const MAX_BODY = 48 * 1024;
const RATE_LIMIT_PER_HOUR = 6;
const RETIRED_API = ["/api/quotes", "/api/referrals", "/api/contact", "/api/calculator"];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

function newId(prefix) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `${prefix}-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

async function hashIp(ip, salt = "muffin-data") {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(buf).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fieldErrors(err) {
  const out = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

function originAllowed(req, env) {
  const origin = req.headers.get("Origin");
  if (!origin) return true; // non-browser clients omit Origin; validation + rate limits still apply
  const self = new URL(req.url).origin;
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return origin === self || allowed.includes(origin);
}

async function readBody(req) {
  if (!(req.headers.get("Content-Type") || "").includes("application/json"))
    return { ok: false, res: json({ ok: false, error: "Unsupported content type." }, 415) };
  const len = Number(req.headers.get("Content-Length") || 0);
  if (len > MAX_BODY) return { ok: false, res: json({ ok: false, error: "Submission too large." }, 413) };
  const reader = req.body?.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  if (reader) {
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_BODY) {
          await reader.cancel();
          return { ok: false, res: json({ ok: false, error: "Submission too large." }, 413) };
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally {
      reader.releaseLock();
    }
  }
  try { return { ok: true, body: JSON.parse(raw) }; }
  catch { return { ok: false, res: json({ ok: false, error: "Invalid request." }, 400) }; }
}

const SKIP = new Set(["consent", "submissionTerms", "companyFax"]);

async function handleSubmission(kind, req, env) {
  const form = FORMS[kind];
  if (!Object.hasOwn(FORMS, kind)) return json({ ok: false, error: "Not found." }, 404);
  const parsedBody = await readBody(req);
  if (!parsedBody.ok) return parsedBody.res;

  const parsed = form.schema.safeParse(parsedBody.body);
  if (!parsed.success) return json({ ok: false, error: "Please check the highlighted fields.", fields: fieldErrors(parsed.error) }, 422);
  const d = parsed.data;
  if (d.companyFax) return json({ ok: true, id: newId(form.prefix), emailed: false }); // honeypot: pretend success

  const ipHash = await hashIp(req.headers.get("CF-Connecting-IP") || "unknown", env.IP_SALT);
  const id = newId(form.prefix);
  const payload = Object.fromEntries(Object.entries(d).filter(([k]) => !SKIP.has(k)));
  const payloadJson = JSON.stringify(payload);
  const name = d.fullName ?? d.contactPerson ?? null;
  const company = d.company ?? d.organisation ?? null;
  const recentDuplicate = `kind = ?1 AND payload = ?2
    AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')`;
  const insert = await env.DB.prepare(
    `INSERT INTO submissions (id, kind, full_name, email, company, country, industry, payload, ip_hash, user_agent) SELECT ?3,?1,?4,?5,?6,?7,?8,?2,?9,?10
    WHERE (SELECT COUNT(*) FROM submissions
           WHERE ip_hash = ?9 AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')) < ?11
      AND NOT EXISTS (SELECT 1 FROM submissions WHERE ${recentDuplicate})`,
  ).bind(kind, payloadJson, id, name, d.email, company, d.country || null, d.industry || null, ipHash, (req.headers.get("User-Agent") || "").slice(0, 300), RATE_LIMIT_PER_HOUR).run();
  if (insert?.meta?.changes === 0) {
    const duplicate = await env.DB.prepare(`SELECT 1 FROM submissions WHERE ${recentDuplicate} LIMIT 1`).bind(kind, payloadJson).first();
    if (duplicate) return json({ ok: false, error: "An identical submission was already received." }, 409);
    return json({ ok: false, error: "Too many submissions from your network. Please try again later or email hello@muffindata.online." }, 429);
  }
  if (insert?.meta?.changes !== 1) throw new Error("submission_write_unconfirmed");

  return json({ ok: true, id, emailed: false }, 201);
}

/** The site as it has always behaved (production behaviour is unchanged). */
const site = {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname.startsWith("/internal/")) {
      if (env.OUTREACH_GOVERNANCE_ENABLED !== "true") return json({ ok: false, error: "not_found" }, 404);
      if (url.protocol !== "https:") return json({ ok: false, error: "https_required" }, 400);
      if (url.hostname !== "www.muffindata.online") return json({ ok: false, error: "not_found" }, 404);
      if (url.pathname.startsWith("/internal/workflow/")) return handleWorkflowGateway(req, env);
      if (url.pathname === "/internal/outreach/outcome" || url.pathname === "/internal/mail/reply/opt-out" ||
          url.pathname === "/internal/mail/inbox" ||
          url.pathname === "/internal/mail/sent-evidence" || url.pathname === "/internal/mail/crm-link" ||
          url.pathname === "/internal/mail/reply/prepare" || url.pathname === "/internal/mail/reply/content" || url.pathname === "/internal/mail/reply/approve" ||
          url.pathname === "/internal/mail/reply/reconcile") {
        return handleInternalRequest(req, env);
      }
      return json({ ok: false, error: "not_found" }, 404);
    }

    if (url.pathname === "/api/webhooks/hostinger") return receiveHostingerEvent(req, env);

    // One-hop 301 to the canonical URL: https + www + no trailing slash, and
    // retired pages → their replacement (shared/canonical.js). Runs for every
    // request because assets.run_worker_first is true in wrangler.jsonc.
    const target = canonicalRedirect(url);
    if (target) return new Response(null, { status: 301, headers: { Location: target, "Cache-Control": "public, max-age=3600" } });

    if (url.pathname === "/api/webhooks/resend" && url.protocol === "https:") {
      return receiveResendEvent(req, env);
    }

    if (url.pathname.startsWith("/api/")) {
      try {
        if (url.pathname === "/api/health") return json({ ok: true, service: "muffin-data", time: new Date().toISOString() });
        if (RETIRED_API.includes(url.pathname)) return json({ ok: false, error: "This endpoint has been retired." }, 410);
        const m = url.pathname.match(/^\/api\/submissions\/([a-z-]+)$/);
        if (!m) return json({ ok: false, error: "Not found." }, 404);
        if (req.method !== "POST") return json({ ok: false, error: "Method not allowed." }, 405);
        if (!originAllowed(req, env)) return json({ ok: false, error: "Forbidden." }, 403);
        return await handleSubmission(m[1], req, env);
      } catch {
        console.error("Submission request failed");
        return json({ ok: false, error: "Something went wrong on our side. Please try again, or email hello@muffindata.online." }, 500);
      }
    }

    // /404 is the not-found page itself: answer it with a real 404 status, not 200 (soft 404).
    if (url.pathname === "/404") {
      const page = await env.ASSETS.fetch(req);
      return new Response(page.body, { status: 404, headers: page.headers });
    }
    return env.ASSETS.fetch(req);
  },
};

/* ───────────── Environments (docs/DEPLOYMENT.md) ─────────────
 * The same build runs on three Workers: muffin-data-dev, muffin-data-staging and muffin-data
 * (production). The configured environment must agree with the exact route host.
 * Dev/staging: never indexed, never send email, keep their own host (no redirect to production). */
export function appEnv(env, hostname) {
  const configured = env?.APP_ENV;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") {
    return configured === undefined || configured === "development" ? "development" : null;
  }
  if (SITE_HOSTS.has(hostname) && configured === "production") return "production";
  if (hostname === "dev.muffindata.online" && configured === "development") return "development";
  if (hostname === "staging.muffindata.online" && configured === "staging") return "staging";
  return null;
}

const NON_PROD_ROBOTS = "User-agent: *\nDisallow: /\n";

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const name = appEnv(env, url.hostname);
    if (!name) return json({ ok: false, error: "unknown_environment" }, 421);
    if (name === "production") return site.fetch(req, env);

    // https only, on the test site's own host.
    if (url.protocol === "http:" && url.hostname.endsWith(".muffindata.online") && !url.pathname.startsWith("/internal/")) {
      url.protocol = "https:";
      return new Response(null, { status: 301, headers: { Location: url.toString() } });
    }
    let res;
    if (url.pathname === "/robots.txt") {
      res = new Response(NON_PROD_ROBOTS, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
    } else if (name === "staging" && url.pathname === STAGING_EMAIL_DESK_STATUS_PATH) {
      res = await handleStagingEmailDeskStatus(req, env);
    } else {
      // Same bindings (its own D1 database), but no email key: test submissions are stored, never emailed.
      const testEnv = Object.assign(Object.create(env), {
        RESEND_API_KEY: undefined,
        OUTREACH_GOVERNANCE_ENABLED: "false",
        OUTREACH_SENDING_ENABLED: "false",
        OUTREACH_TRANSPORT: undefined,
        RESEND_DELIVERY_TRACKING_ENABLED: "false",
        HOSTINGER_INBOUND_ENABLED: "false",
        HUBSPOT_INBOX_READ_TOKEN: undefined,
      });
      res = await site.fetch(req, testEnv);
    }
    const out = new Response(res.body, res);
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    out.headers.set("X-MuffinData-Env", name);
    return out;
  },
};
