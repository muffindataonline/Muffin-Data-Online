import { Link, useLocation } from "react-router-dom";
import { ArrowRight, AlertTriangle } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { CheckList } from "@/components/ui/CheckList";
import { IndustryIcon } from "@/components/ui/IndustryIcon";
import { FaqList } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { industryBySlug, ADDITIONAL_SECTORS } from "@/content/industries";
import NotFound from "./NotFound";
import { prefillLink } from "@/lib/prefill";

/** One template, 17 genuinely different pages: all copy comes from src/content/industries.js. */
export default function IndustryDetail() {
  const { pathname } = useLocation();
  const ind = industryBySlug(pathname.replace(/\/+$/, "").split("/").pop());
  if (!ind) return <NotFound />;
  // Clean hrefs; the industry is pre-selected via link state (src/lib/prefill.js).
  const sellLink = prefillLink("/sell-your-data#form", { industry: ind.name });
  const evalLink = prefillLink("/get-a-data-evaluation", { industry: ind.name });
  const faqs = ind.faqs.map((f, i) => ({ ...f, id: `${ind.slug}-faq-${i + 1}` }));

  return (
    <>
      <PageHero crumb={ind.short} parent={["Industries", "/industries"]} eyebrow={`${ind.name === "Other" ? "Specialist industries" : ind.name} · data acquisition`} title={ind.headline} intro={ind.intro}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button {...sellLink} arrow>{ind.cta}</Button>
          <Button {...evalLink} variant="light">Get a data evaluation</Button>
        </div>
      </PageHero>

      {/* Why valuable */}
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-gold text-ink"><IndustryIcon name={ind.icon} className="h-7 w-7" /></span>
            <h2 className="text-[2rem] leading-[1.1] sm:text-[2.6rem]">Why {ind.slug === "other-industries" ? "specialist" : ind.short.toLowerCase()} data may be valuable</h2>
          </div>
          <Reveal className="space-y-5 text-[17px] leading-relaxed text-ink/80">{ind.why.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</Reveal>
        </div>
      </section>

      {/* Assets + companies */}
      <section className="section border-y border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="eyebrow">Examples of eligible data assets</p>
            <h2 className="mt-3 text-3xl">Data we're interested in</h2>
            <CheckList className="mt-8" cols={2} items={ind.assets} />
            {ind.slug === "other-industries" && (
              <ul className="mt-10 grid gap-3 sm:grid-cols-2">{ADDITIONAL_SECTORS.map((s) => <li key={s.name} className="rounded-md border border-line p-4"><span className="font-semibold">{s.name}</span><span className="mt-0.5 block text-sm text-muted">{s.examples}</span></li>)}</ul>
            )}
          </div>
          <div className="rounded-md bg-canvas p-7">
            <p className="eyebrow">Typical company types</p>
            <h2 className="mt-3 text-2xl">Who may submit data</h2>
            <CheckList className="mt-6" variant="dot" items={ind.companies} />
          </div>
        </div>
      </section>

      {/* Considerations + evaluation */}
      <section className="section">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <Reveal className="card h-full p-7 sm:p-9">
            <p className="eyebrow"><AlertTriangle className="h-3.5 w-3.5" aria-hidden />Ownership &amp; permissions</p>
            <h2 className="mt-3 text-2xl">Data ownership and permission considerations</h2>
            <CheckList className="mt-6" variant="dot" items={ind.considerations} />
            <p className="mt-6 text-sm text-muted">We do not imply that any company can automatically sell restricted, confidential or regulated records. <Link to="/trust-governance" className="link">Trust &amp; governance</Link></p>
          </Reveal>
          <Reveal delay={0.06} className="card h-full p-7 sm:p-9">
            <p className="eyebrow">Our evaluation</p>
            <h2 className="mt-3 text-2xl">How Muffin Data evaluates the opportunity</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">Alongside our standard rights, quality and commercial review, for {ind.slug === "other-industries" ? "specialist" : ind.short.toLowerCase()} data we look closely at:</p>
            <CheckList className="mt-5" items={ind.evaluation} />
            <Link to="/how-it-works" className="link mt-6 inline-flex items-center gap-1 text-sm">The seven-stage process <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
          </Reveal>
        </div>
      </section>

      {/* CTA strip */}
      <section className="bg-night py-14 text-white">
        <div className="container-x flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl !text-white">Tell us what your company has.</h2>
            <p className="mt-2 text-white/65">How it was generated, and what rights your organisation holds.</p>
          </div>
          <Button {...sellLink} arrow>{ind.cta}</Button>
        </div>
      </section>

      {/* FAQs + related */}
      <section className="section bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div>
            <h2 className="mb-6 text-3xl">{ind.short === "Other industries" ? "Specialist industry" : ind.short} data FAQs</h2>
            <FaqList items={faqs} defaultOpen={0} />
            <PurchaseNotice className="mt-8" />
          </div>
          <nav aria-label="Related industries">
            <p className="eyebrow mb-4">Related industries</p>
            <ul className="space-y-2">
              {ind.related.map((s) => { const r = industryBySlug(s); return r && (
                <li key={s}><Link to={`/industries/${s}`} className="group flex items-center justify-between rounded-md border border-line bg-canvas/50 px-4 py-3 transition hover:border-gold">
                  <span className="flex items-center gap-3 font-semibold"><IndustryIcon name={r.icon} className="h-4 w-4 text-gold-deep" />{r.name}</span><ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5" aria-hidden />
                </Link></li>
              ); })}
              <li><Link to="/industries" className="link mt-2 inline-block text-sm">All industries</Link></li>
            </ul>
          </nav>
        </div>
      </section>
      <FinalCta title={ind.headline.split(" — ")[0] === ind.headline ? "Your business has data. We want to explore buying it." : `Sell your ${ind.slug === "other-industries" ? "specialist" : ind.short.toLowerCase()} data to Muffin Data.`} cta={ind.cta} {...sellLink} />
    </>
  );
}
