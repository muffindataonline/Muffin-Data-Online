/**
 * Canonical URL policy — the single source for the preferred origin.
 *
 * Preferred format: https://www.muffindata.online/<path-without-trailing-slash>
 *
 * canonicalRedirect() is used by the Worker (worker/index.js), which runs first
 * for EVERY request (wrangler.jsonc → assets.run_worker_first: true). It returns
 * the single 301 target for a request, or null when the URL is already canonical.
 * One hop only: protocol, host, trailing slash and retired-page redirects are
 * resolved together, so there are no redirect chains.
 */
import { REDIRECTS } from "./redirects.js";

export const CANONICAL_HOST = "www.muffindata.online";
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;
/** Hosts we own. Anything else (localhost, *.workers.dev previews) is left alone. */
export const SITE_HOSTS = new Set(["muffindata.online", "www.muffindata.online"]);

/**
 * Query parameters still carried over when a RETIRED page redirects to its
 * replacement. Others (e.g. ?stage= on /get-a-quote, ?tools= from old builds)
 * have no meaning on the new page and are dropped so they don't create
 * duplicate parameter URLs. Canonical-host redirects keep the full query.
 */
const KEEP_ON_RETIRED = new Set(["industry", "country", "topic"]);
const keepParam = (k) => KEEP_ON_RETIRED.has(k) || k.startsWith("utm_") || k === "gclid";

/** @param {URL} url @returns {string|null} absolute 301 target, or null */
export function canonicalRedirect(url) {
  // API calls are never redirected (a 301 would turn a POST into a GET).
  if (url.pathname.startsWith("/api/")) return null;

  const ownHost = SITE_HOSTS.has(url.hostname);
  let path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") || "/" : "/";
  // File-style page URLs (/about/index.html, /about.html, /index.html) → the clean URL,
  // as a 301 in this same hop. Left to the static-asset layer they got a temporary 307,
  // and on http/apex hosts a two-hop chain. (/404.html → /404, which the Worker answers with 404.)
  if (path.endsWith(".html")) path = path.replace(/\/index\.html$/, "").replace(/\.html$/, "") || "/";
  let search = url.search;

  const retired = REDIRECTS[path];
  if (retired) {
    path = retired;
    const kept = new URLSearchParams();
    for (const [k, v] of url.searchParams) if (keepParam(k)) kept.append(k, v);
    search = kept.toString() ? `?${kept}` : "";
  }

  if (!ownHost) {
    // Local dev / preview hosts: only path fixes, relative to the same origin.
    return retired || path !== url.pathname ? `${url.origin}${path}${search}` : null;
  }

  const target = `${CANONICAL_ORIGIN}${path}${search}`;
  const current = `${url.protocol}//${url.host}${url.pathname}${url.search}`;
  return target === current ? null : target;
}

/** Absolute canonical URL for a site path ("/" → "https://www.muffindata.online/"). */
export const canonicalUrl = (path) => CANONICAL_ORIGIN + (path === "/" ? "/" : path);
