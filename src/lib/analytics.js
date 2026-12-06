/**
 * Google Analytics 4 with Google Consent Mode — BASIC implementation.
 *
 *  • Off entirely unless VITE_GA_MEASUREMENT_ID is set at build time (format G-XXXXXXXXXX).
 *  • Analytics consent defaults to DENIED. The Google tag (gtag.js) is NOT requested,
 *    and nothing is sent to Google, until the visitor explicitly accepts analytics.
 *  • Withdrawing consent stops all further collection (consent update + ga-disable flag +
 *    removal of first-party _ga cookies).
 *  • Advertising signals are always denied; Google signals / ad personalization are off.
 *  • Page views are sent manually (send_page_view: false) so SPA navigation never double-counts.
 *  • Only whitelisted, non-personal parameters are ever sent — never form contents.
 *
 * No inline script is used, so the site's Content-Security-Policy keeps script-src strict
 * apart from the Google tag domain.
 *
 * The same build is deployed to development, staging and production, so the tag only ever loads
 * on the production hosts — test sites never send data to the production GA4 property.
 */

const RAW_ID = (import.meta.env?.VITE_GA_MEASUREMENT_ID ?? "").trim();
export const GA_ID = /^G-[A-Z0-9]{4,20}$/.test(RAW_ID) ? RAW_ID : "";
export const analyticsConfigured = () => GA_ID !== "";

const PRODUCTION_HOSTS = ["www.muffindata.online", "muffindata.online"];
export const onProductionHost = () => typeof window !== "undefined" && PRODUCTION_HOSTS.includes(window.location?.hostname);

const STORAGE_KEY = "md-consent";
const CONSENT_VERSION = 1; // bump when the cookie notice changes materially, to ask again
const listeners = new Set();
const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

/* ───────────── consent record (strictly necessary; stored only on this device) ───────────── */

/** @returns {{analytics: boolean, ts: string, v: number} | null} null = no choice yet */
export function getConsent() {
  if (!isBrowser()) return null;
  try {
    const c = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    return c && c.v === CONSENT_VERSION && typeof c.analytics === "boolean" ? c : null;
  } catch {
    return null;
  }
}

export function setConsent(analytics) {
  const record = { v: CONSENT_VERSION, analytics: Boolean(analytics), ts: new Date().toISOString() };
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch { /* storage blocked: choice applies to this page only */ }
  applyConsent(record.analytics);
  listeners.forEach((fn) => fn(record));
  return record;
}

export const onConsentChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Ask any mounted consent UI to open the preferences dialog (used by "Cookie settings" links). */
export const openCookieSettings = () => isBrowser() && window.dispatchEvent(new CustomEvent("md:open-cookie-settings"));

/* ───────────── Google tag ───────────── */

let enabled = false;
let scriptRequested = false;
let currentPage = null;

function gtag() { window.dataLayer.push(arguments); } // eslint-disable-line prefer-rest-params

function ensureGtagStub() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = gtag;
    // Basic Consent Mode: everything denied by default. Only ever reached after consent,
    // but the default is still declared first, as Google requires.
    window.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  }
}

function loadTag() {
  if (scriptRequested || document.getElementById("ga4-gtag")) { scriptRequested = true; return; }
  scriptRequested = true;
  const s = document.createElement("script");
  s.id = "ga4-gtag";
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, {
    send_page_view: false, // page views are sent explicitly on each route change
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
}

function deleteGaCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => n === "_ga" || n.startsWith("_ga_")).forEach((name) => {
    domains.forEach((d) => { document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}; SameSite=Lax`; });
  });
}

function applyConsent(granted) {
  if (!analyticsConfigured() || !isBrowser() || !onProductionHost()) return;
  if (granted) {
    window[`ga-disable-${GA_ID}`] = false;
    ensureGtagStub();
    window.gtag("consent", "update", { analytics_storage: "granted" });
    loadTag();
    const wasEnabled = enabled;
    enabled = true;
    if (!wasEnabled && currentPage) sendPageView(currentPage); // count the page the visitor accepted on
  } else {
    enabled = false;
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
    window[`ga-disable-${GA_ID}`] = true;
    deleteGaCookies();
  }
}

/** Call once on app start (browser only): applies a previously stored choice. */
export function initAnalytics() {
  if (!analyticsConfigured() || !isBrowser()) return;
  const c = getConsent();
  if (c?.analytics) applyConsent(true);
}

/* ───────────── events (privacy-safe whitelist) ───────────── */

export const EVENTS = ["page_view", "supplier_form_start", "supplier_form_submit", "buyer_form_start", "buyer_form_submit", "contact_form_start", "contact_form_submit", "contact_click", "email_click"];
const ALLOWED_PARAMS = new Set(["form_type", "link_location", "page_path", "page_location", "page_title"]);

/** Strip query strings and fragments so no form value or identifier can leak via URLs. */
const cleanPath = (p) => (p || "/").split(/[?#]/)[0] || "/";

export function track(name, params = {}) {
  if (!enabled || !EVENTS.includes(name) || !window.gtag) return false;
  const safe = {};
  for (const [k, v] of Object.entries(params)) if (ALLOWED_PARAMS.has(k) && typeof v === "string") safe[k] = v.slice(0, 100);
  window.gtag("event", name, safe);
  return true;
}

function sendPageView(path) {
  track("page_view", { page_path: path, page_location: `${window.location.origin}${path}`, page_title: document.title.slice(0, 100) });
}

/** Called on every route change. De-duplicates repeated calls for the same path. */
export function trackPageView(pathname) {
  const path = cleanPath(pathname);
  if (path === currentPage) return;
  currentPage = path;
  if (enabled) sendPageView(path);
}

/** Form kinds → analytics group (no form content is ever sent). */
export const FORM_GROUP = { sell: "supplier", evaluation: "supplier", partner: "supplier", "ai-developer": "buyer", contact: "contact" };

export function trackFormStart(kind) {
  const g = FORM_GROUP[kind];
  if (g) track(`${g}_form_start`, { form_type: kind, page_path: cleanPath(window.location.pathname) });
}
export function trackFormSubmit(kind) {
  const g = FORM_GROUP[kind];
  if (g) track(`${g}_form_submit`, { form_type: kind, page_path: cleanPath(window.location.pathname) });
}

/** Test hook only. */
export const __state = () => ({ enabled, scriptRequested, currentPage });
