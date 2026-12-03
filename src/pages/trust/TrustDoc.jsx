import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { FinalCta } from "@/components/sections/FinalCta";

const DOCS = [["Trust overview", "/trust"], ["De-identification standard", "/de-identification-standard"], ["Licence terms", "/licence-terms"], ["Data rights", "/data-rights-india"]];

/** Layout for Trust sub-pages: dark hero + side nav + readable body. */
export function TrustDoc({ crumb, title, intro, current, children, note }) {
  return (
    <>
      <PageHero crumb={crumb} parent={["Trust", "/trust"]} eyebrow="Trust" title={title} intro={intro} />
      <section className="bg-champagne-soft py-16 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="Trust documents" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {DOCS.map(([l, to]) => (
                <li key={to}><Link to={to} aria-current={to === current ? "page" : undefined} className={`block rounded-[4px] px-3 py-2 text-sm transition ${to === current ? "bg-paper font-semibold text-ink shadow-[var(--shadow-card)]" : "text-ink/60 hover:text-ink"}`}>{l}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 space-y-6">
            {children}
            {note && <p className="text-xs leading-relaxed text-muted">{note}</p>}
          </div>
        </div>
      </section>
      <FinalCta title="Your records are already an asset. Start earning from them." cta="Get a quote" to="/get-a-quote" />
    </>
  );
}
