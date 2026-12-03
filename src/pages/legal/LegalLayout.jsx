import { NavLink } from "react-router-dom";
import { SITE } from "@/config/site";

const links = [["Privacy policy", "/privacy-policy"], ["Terms of use", "/terms-of-use"], ["Data submission terms", "/data-submission-terms"], ["Cookie policy", "/cookie-policy"], ["Data acquisition policy", "/data-acquisition-policy"]];

export function LegalLayout({ title, intro, children }) {
  return (
    <section className="pb-24 pt-12 sm:pt-16">
      <div className="container-x grid gap-12 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Legal" className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow mb-4">Legal</p>
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            {links.map(([l, to]) => (
              <li key={to}><NavLink to={to} className={({ isActive }) => `block rounded-lg px-3 py-2 text-sm transition ${isActive ? "bg-paper font-semibold text-ink shadow-[var(--shadow-card)]" : "text-muted hover:text-ink"}`}>{l}</NavLink></li>
            ))}
          </ul>
        </nav>
        <article className="card max-w-3xl p-6 sm:p-12">
          <h1 className="text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-muted">Last updated: {SITE.legalUpdated}</p>
          <p className="mt-6 text-[16px] leading-7 text-ink/80">{intro}</p>
          <p className="mt-4 rounded-md bg-champagne-soft px-4 py-3 text-[13px] leading-relaxed text-ink/75">This document is provided for transparency and should be reviewed by qualified legal counsel for the jurisdictions in which {SITE.name} operates.</p>
          <div className="prose-legal mt-4">{children}</div>
        </article>
      </div>
    </section>
  );
}
