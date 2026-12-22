import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ShieldCheck, ExternalLink } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { FaqList } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { guideByPath } from "@/content/guides";
import { LABELS, VERIFIED_LABEL, BUYERS, buyersFor, PAYMENT_PUBLIC, RESEARCHED_NOT_LISTED } from "@/content/buyers";
import NotFound from "./NotFound";

const LABEL_STYLE = {
  programme: "bg-emerald-50 text-emerald-800 border-emerald-200",
  marketplace: "bg-champagne-soft text-ink border-champagne",
  potential: "bg-paper text-ink/80 border-line",
  broker: "bg-canvas text-ink/80 border-line",
  vendor: "bg-canvas text-muted border-line",
};

function LabelBadge({ k }) {
  const l = LABELS[k];
  return <span className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] ${LABEL_STYLE[k]}`}><span aria-hidden>{l.n}</span>{l.t}</span>;
}

/** One sourced directory entry. External links are nofollow: listing is not endorsement. */
function BuyerEntry({ b, showPayment = true }) {
  return (
    <article className="card h-full p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-sans text-[17px] font-semibold tracking-normal">{b.name}</h3>
        <LabelBadge k={b.label} />
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 text-[14px] leading-relaxed sm:grid-cols-[150px_1fr]">
        <dt className="text-muted">Country / market</dt><dd>{b.country}</dd>
        <dt className="text-muted">Category</dt><dd>{b.category}</dd>
        <dt className="text-muted">Data it works with</dt><dd>{b.data}</dd>
        <dt className="text-muted">Programme</dt><dd>{b.programme}</dd>
        {showPayment && (<><dt className="text-muted">Payment information</dt><dd>{b.payment}</dd></>)}
        <dt className="text-muted">Sources</dt>
        <dd>
          <ul className="space-y-1">
            {b.sources.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="nofollow noopener noreferrer" className="link inline-flex items-center gap-1">{t}<ExternalLink aria-hidden className="h-3 w-3" /><span className="sr-only">(opens in a new tab)</span></a></li>)}
          </ul>
        </dd>
        <dt className="text-muted">Last verified</dt><dd>{b.verified || VERIFIED_LABEL}</dd>
      </dl>
      {b.note && <p className="mt-4 rounded-[4px] bg-canvas px-3 py-2 text-[13px] leading-relaxed text-ink/75">{b.note}</p>}
    </article>
  );
}

function Methodology() {
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-2">
      <div>
        <h3 className="text-xl">How entries are classified</h3>
        <ul className="mt-5 space-y-3">
          {Object.entries(LABELS).map(([k, l]) => <li key={k} className="space-y-1"><LabelBadge k={k} /><p className="text-[14px] leading-relaxed text-muted">{l.d}</p></li>)}
        </ul>
      </div>
      <div className="space-y-5 text-[15px] leading-relaxed text-ink/80">
        <h3 className="text-xl">Method</h3>
        <p>Each organization was checked against its own website, official documentation or reputable reporting, and classified by what it publicly does — not by its size or reputation. A company that sells data or data services is never described as a buyer.</p>
        <p>This is a research shortlist, not a ranking. Inclusion is not an endorsement, and listing does not establish a commercial relationship with Muffin Data. Buyer requirements change: confirm current terms directly with each organization. Last verified {VERIFIED_LABEL}.</p>
        <h3 className="pt-2 text-xl">Researched but not listed</h3>
        <ul className="space-y-3">{RESEARCHED_NOT_LISTED.map(([n, why]) => <li key={n}><span className="font-medium">{n}.</span> <span className="text-muted">{why}</span></li>)}</ul>
      </div>
    </div>
  );
}

function PaymentTable() {
  return (
    <div className="mt-8 overflow-x-auto rounded-md border border-line bg-paper">
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <caption className="sr-only">Publicly available payment information, with sources</caption>
        <thead className="border-b border-line bg-canvas font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <tr><th scope="col" className="p-4">Organization</th><th scope="col" className="p-4">What is public</th><th scope="col" className="p-4">Type of figure</th><th scope="col" className="p-4">Source</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {PAYMENT_PUBLIC.map((b) => (
            <tr key={b.id} className="align-top">
              <th scope="row" className="p-4 font-medium">{b.name}</th>
              <td className="p-4 leading-relaxed">{b.payment}</td>
              <td className="p-4 text-muted">{b.disclosure === "self-published" ? "Company's own marketing statement" : "Reported by media; not confirmed by both parties"}</td>
              <td className="p-4"><a href={b.sources[0][1]} target="_blank" rel="nofollow noopener noreferrer" className="link">{b.sources[0][0]}</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One template for the SEO guide pages: all copy lives in src/content/guides.js. */
export default function Guide() {
  const { pathname } = useLocation();
  const g = guideByPath(pathname.replace(/\/+$/, ""));
  if (!g) return <NotFound />;
  const slug = g.path.slice(1);
  const buyerGuide = g.path === "/data-buying-companies";
  const faqs = g.faqs.map((f, i) => ({ ...f, id: `${slug}-faq-${i + 1}` }));

  return (
    <>
      <PageHero
        crumb={g.crumb}
        parent={g.parent}
        eyebrow={g.eyebrow}
        title={<>{g.title} <span className="text-gold-deep">{g.titleAccent}</span></>}
        intro={g.intro.map((p, i) => <p key={i} className={i ? "mt-4" : ""}>{p}</p>)}
      >
        <div className={buyerGuide ? "mt-5 flex flex-col gap-3 sm:flex-row" : "mt-8 flex flex-col gap-3 sm:flex-row"}>
          <Button to={g.cta.to} arrow>{g.cta.label}</Button>
          <Button to="/sell-your-data" variant="light">Sell your data</Button>
        </div>
        <p className="mt-6 flex max-w-xl gap-2.5 text-[13px] leading-relaxed text-white/50">
          <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          The initial assessment uses high-level information only. No raw files, credentials or confidential records are needed to start.
        </p>
      </PageHero>

      {buyerGuide && (
        <nav aria-label="On this page" className="border-b border-line bg-paper">
          <ul className="container-x flex flex-wrap gap-x-6 gap-y-1 py-3 text-sm font-semibold">
            <li><a className="link inline-block py-2" href="#buyer-comparison">Compare buyer types</a></li>
            <li><a className="link inline-block py-2" href="#buyer-directory">Browse the sourced directory</a></li>
            <li><a className="link inline-block py-2" href="#muffin-data-evaluation">Muffin Data evaluation</a></li>
            <li><a className="link inline-block py-2" href="#seller-resources">Seller resources</a></li>
          </ul>
        </nav>
      )}

      {g.sections.map((s) => (
        <section key={s.title} id={s.id} tabIndex={s.id ? -1 : undefined} className={`${s.compactSpacing ? "py-8 sm:py-12" : "section"} ${s.bg === "paper" ? "border-y border-line bg-paper" : ""}`}>
          <div className="container-x">
            <div className={s.id === "buyer-directory" ? "flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between" : undefined}>
              <SectionHeading eyebrow={s.eyebrow} title={s.title} />
              {s.id === "buyer-directory" && <Button to={g.cta.to} arrow className="shrink-0">{g.cta.label}</Button>}
            </div>
            {s.paras && (
              <Reveal className={"max-w-3xl text-[17px] leading-relaxed text-ink/80 " + (s.compactSpacing ? "mt-4 space-y-3" : "mt-6 space-y-5")}>
                {s.paras.map((p) => <p key={p.slice(0, 32)}>{p}</p>)}
              </Reveal>
            )}
            {s.list && <Reveal className={s.compactSpacing ? "mt-4 max-w-5xl" : "mt-8 max-w-5xl"}><CheckList items={s.list} cols={s.cols ?? 1} variant={s.variant ?? "check"} /></Reveal>}
            {s.cards && (
              <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.cards.map((c, i) => (
                  <Reveal as="li" key={c.t} delay={(i % 3) * 0.04} className="card h-full p-6">
                    <h3 className="font-sans text-[16px] font-semibold tracking-normal">{c.t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{c.d}</p>
                  </Reveal>
                ))}
              </ul>
            )}
            {s.directory && s.compact && (
              <div className="mt-10 overflow-x-auto rounded-md border border-line bg-paper">
                <table className="w-full min-w-[640px] text-left text-[14px]">
                  <caption className="sr-only">Organizations relevant to US data owners, with their type and source</caption>
                  <thead className="border-b border-line bg-canvas font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                    <tr><th scope="col" className="p-4">Organization</th><th scope="col" className="p-4">Type</th><th scope="col" className="p-4">What it does with data</th><th scope="col" className="p-4">Source</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {buyersFor(s.directory).map((b) => (
                      <tr key={b.id} className="align-top">
                        <th scope="row" className="p-4 font-medium">{b.name}</th>
                        <td className="p-4"><LabelBadge k={b.label} /></td>
                        <td className="p-4 leading-relaxed">{b.category}</td>
                        <td className="p-4"><a href={b.sources[0][1]} target="_blank" rel="nofollow noopener noreferrer" className="link">{b.sources[0][0]}</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-line px-4 py-3 text-[13px] text-muted">Last verified {VERIFIED_LABEL}. Full profiles, eligibility notes and payment information are in the <Link to="/data-buying-companies" className="link">global directory</Link>.</p>
              </div>
            )}
            {s.directory && !s.compact && (
              <div className="mt-10 grid gap-5 lg:grid-cols-2">
                {(s.directory === "all" ? BUYERS : buyersFor(s.directory)).map((b) => <BuyerEntry key={b.id} b={b} showPayment={s.showPayment !== false} />)}
              </div>
            )}
            {s.payments && <PaymentTable />}
            {s.methodology && <Methodology />}
            {s.methodologyDisclosure && (
              <details className="mt-6 rounded-md border border-line bg-paper p-4">
                <summary className="cursor-pointer font-semibold">Directory sources and research method</summary>
                <Methodology />
              </details>
            )}
            {s.note && <p className="mt-6 max-w-3xl text-sm text-muted">{s.note}</p>}
            {s.links && (
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                {s.links.map(([label, to]) => (
                  <li key={to}><Link to={to} className="inline-flex items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">{label} <ArrowRight aria-hidden className="h-4 w-4" /></Link></li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}

      {/* FAQ + CTA band, with reassurance next to the call to action */}
      <section className="section border-t border-line">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="eyebrow mb-4">Frequently asked questions</p>
            <h2 className="text-[2rem] leading-[1.1] sm:text-5xl">Common questions</h2>
            <div className="mt-8"><Button to={g.cta.to} arrow>{g.cta.label}</Button></div>
            <p className="mt-4 text-sm text-muted">A high-level description is enough to begin. An enquiry does not guarantee acceptance, purchase, valuation or payment.</p>
          </div>
          <div>
            <FaqList items={faqs} />
            <PurchaseNotice className="mt-8" />
          </div>
        </div>
      </section>

      {g.related && (
        <nav aria-label="Related pages" className="border-t border-line bg-paper">
          <div className="container-x flex flex-col gap-4 py-8 md:flex-row md:items-center">
            <p className="mono-label text-muted">Related</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {g.related.map(([label, to]) => (
                <li key={to}><Link to={to} className="inline-flex items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">{label} <ArrowRight aria-hidden className="h-4 w-4" /></Link></li>
              ))}
            </ul>
          </div>
        </nav>
      )}

      <FinalCta
        title={buyerGuide ? "Request an individual data evaluation." : "Explore a data partnership."}
        text="Tell us what type of business data your organization owns or is authorized to license. Start with a high-level overview so our team can review whether there may be a fit."
        cta={g.cta.label}
        to={g.cta.to}
        secondary={false}
      />
    </>
  );
}
