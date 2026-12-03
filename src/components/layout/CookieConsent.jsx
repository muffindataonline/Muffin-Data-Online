import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  analyticsConfigured, getConsent, setConsent, onConsentChange, initAnalytics,
  trackPageView, trackFormStart, track,
} from "@/lib/analytics";

/**
 * Cookie consent banner + preferences dialog, and the analytics listeners.
 * Renders nothing (and loads nothing) unless a GA4 Measurement ID is configured.
 * Server-rendered HTML never contains the banner; it appears after hydration
 * only for visitors who have not made a choice.
 */
export function CookieConsent() {
  const configured = analyticsConfigured();
  const { pathname } = useLocation();
  const [banner, setBanner] = useState(false);
  const [dialog, setDialog] = useState(false);

  // Apply a stored choice once; show the banner if there is none.
  useEffect(() => {
    if (!configured) return;
    initAnalytics();
    setBanner(getConsent() === null);
    const openSettings = () => { setDialog(true); };
    window.addEventListener("md:open-cookie-settings", openSettings);
    const off = onConsentChange(() => setBanner(false));
    return () => { window.removeEventListener("md:open-cookie-settings", openSettings); off(); };
  }, [configured]);

  // One page_view per route (de-duplicated inside trackPageView).
  useEffect(() => { if (configured) trackPageView(pathname); }, [configured, pathname]);

  // Privacy-safe interaction events: which form was started, mailto / contact clicks.
  useEffect(() => {
    if (!configured) return;
    const started = new WeakSet();
    const onFocus = (e) => {
      const form = e.target?.closest?.("form[data-form]");
      if (form && !started.has(form)) { started.add(form); trackFormStart(form.dataset.form); }
    };
    const onClick = (e) => {
      const a = e.target?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const loc = window.location.pathname;
      if (href.startsWith("mailto:")) track("email_click", { link_location: loc });
      else if (href.startsWith("tel:") || /^\/contact(\?|#|$)/.test(href)) track("contact_click", { link_location: loc });
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("focusin", onFocus); document.removeEventListener("click", onClick, true); };
  }, [configured]);

  if (!configured) return null;
  return (
    <>
      {banner && !dialog && <Banner onCustomize={() => setDialog(true)} />}
      {dialog && <PreferencesDialog onClose={() => setDialog(false)} />}
    </>
  );
}

function Banner({ onCustomize }) {
  return (
    <section role="region" aria-labelledby="cookie-banner-title" className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/10 bg-night-2 text-white shadow-2xl">
      <div className="container-x flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <h2 id="cookie-banner-title" className="font-sans text-[15px] font-semibold tracking-normal !text-white">Your cookie choices</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-white/70">
            We use strictly necessary storage to run this site. With your permission, we'd also like to use Google Analytics to understand how the site is used. Analytics stays off unless you accept, and you can change your choice at any time. <Link to="/cookie-policy" className="text-gold underline underline-offset-2">Cookie Policy</Link>
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <ConsentButton onClick={() => setConsent(false)}>Reject analytics</ConsentButton>
          <ConsentButton onClick={onCustomize}>Customize</ConsentButton>
          <ConsentButton onClick={() => setConsent(true)}>Accept analytics</ConsentButton>
        </div>
      </div>
    </section>
  );
}

/** Accept and Reject are given identical visual weight on purpose. */
function ConsentButton({ children, onClick }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center justify-center rounded-[3px] border border-white/40 px-5 py-3 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-white transition hover:bg-white hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">
      {children}
    </button>
  );
}

function PreferencesDialog({ onClose }) {
  const [analytics, setAnalytics] = useState(() => getConsent()?.analytics ?? false);
  const dialogRef = useRef(null);
  const returnFocus = useRef(null);

  useEffect(() => {
    returnFocus.current = document.activeElement;
    dialogRef.current?.querySelector("input, button")?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      if (e.key === "Tab") { // keep focus inside the dialog
        const f = [...dialogRef.current.querySelectorAll("button, input, a[href]")];
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); returnFocus.current?.focus?.(); };
  }, [onClose]);

  const save = (value) => { setConsent(value); onClose(); };

  return (
    <div className="fixed inset-0 z-[70] grid place-items-end bg-black/50 p-0 sm:place-items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="cookie-prefs-title" className="max-h-[90dvh] w-full overflow-y-auto rounded-t-[8px] bg-paper p-6 text-ink sm:max-w-lg sm:rounded-[8px] sm:p-8">
        <h2 id="cookie-prefs-title" className="text-2xl">Cookie preferences</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">Choose which optional technologies we may use. Your choice is saved on this device and you can change it at any time from "Cookie settings" in the footer.</p>

        <div className="mt-6 space-y-4">
          <div className="rounded-md border border-line p-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-sans text-[15px] font-semibold tracking-normal">Strictly necessary</h3>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Always on</span>
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">Needed for the site to work and stay secure — for example, remembering this cookie choice and protecting forms against abuse. These cannot be switched off.</p>
          </div>
          <div className="rounded-md border border-line p-4">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="consent-analytics" className="font-sans text-[15px] font-semibold">Analytics (Google Analytics 4)</label>
              <input id="consent-analytics" type="checkbox" role="switch" aria-checked={analytics} checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="h-5 w-5 accent-[#c9a24a]" />
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">Helps us understand which pages are visited and whether forms are started or submitted, using aggregated statistics. We never send form contents, names, email addresses or phone numbers to Google. Off unless you switch it on.</p>
          </div>
        </div>

        <p className="mt-5 text-[13px] text-muted">Read our <Link to="/cookie-policy" className="link" onClick={onClose}>Cookie Policy</Link> and <Link to="/privacy-policy" className="link" onClick={onClose}>Privacy Policy</Link>.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => save(false)} className="rounded-[3px] border border-ink/25 px-5 py-3 font-mono text-[12px] uppercase tracking-[0.12em] hover:bg-ink hover:text-white">Reject analytics</button>
          <button type="button" onClick={() => save(analytics)} className="rounded-[3px] border border-ink bg-ink px-5 py-3 font-mono text-[12px] uppercase tracking-[0.12em] text-white hover:bg-black">Save choices</button>
        </div>
      </div>
    </div>
  );
}
