import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { IndustryIcon } from "@/components/ui/IndustryIcon";
import { FinalCta } from "@/components/sections/FinalCta";
import { INDUSTRIES, ADDITIONAL_SECTORS } from "@/content/industries";
import { CTA } from "@/config/site";
import { prefillLink } from "@/lib/prefill";

export default function Industries() {
  const main = INDUSTRIES.filter((i) => i.slug !== "other-industries");
  return (
    <>
      <PageHero
        crumb="Industries"
        eyebrow="Industry directory"
        title={<>We buy business data <span className="text-gold-deep">from practically every industry.</span></>}
        intro="Muffin Data is not only interested in technology companies. We evaluate eligible business data from manufacturers, hospitals, retailers, carriers, farms, law firms, call centres and many more. Choose your sector to see the data assets we're interested in and how we assess them."
      >
        <div className="mt-8"><Button to={CTA.sell.to} arrow>Sell your data</Button></div>
      </PageHero>

      <section className="section">
        <div className="container-x">
          <nav aria-label="Jump to industry" className="mb-12 flex flex-wrap gap-2">
            {main.map((i) => <a key={i.slug} href={`#${i.slug}`} className="chip hover:border-gold">{i.short}</a>)}
            <a href="#more" className="chip hover:border-gold">More sectors</a>
          </nav>
          <div className="grid gap-6 lg:grid-cols-2">
            {main.map((i) => (
              <Reveal key={i.slug}>
                <article id={i.slug} className="card flex h-full scroll-mt-28 flex-col p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-md bg-champagne-soft text-gold-deep"><IndustryIcon name={i.icon} /></span>
                    <h2 className="text-[1.6rem] leading-tight">{i.name}</h2>
                  </div>
                  <h3 className="mono-label mt-6 text-muted">Data categories</h3>
                  <ul className="mt-3 flex flex-wrap gap-1.5">{i.assets.slice(0, 7).map((a) => <li key={a} className="chip !text-[12px]">{a}</li>)}</ul>
                  <p className="mt-5 text-sm leading-relaxed text-muted"><span className="font-semibold text-ink">Typical sellers: </span>{i.companies.join(", ")}.</p>
                  <div className="mt-auto flex flex-wrap items-center gap-4 pt-7">
                    <Button to={`/industries/${i.slug}`} variant="ghost" arrow className="!px-4 !py-2.5">{i.short} data</Button>
                    <Link {...prefillLink("/sell-your-data#form", { industry: i.name })} className="link text-sm">Sell your data</Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="more" className="section scroll-mt-20 border-t border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="Additional sectors" title="Specialist and emerging industries." intro="We also consider eligible data from these sectors — and any other legitimate business. Restricted, classified, confidential or regulated information cannot automatically be purchased." />
          <ul className="mt-10 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {ADDITIONAL_SECTORS.map((s) => (
              <li key={s.name} className="bg-paper p-5">
                <h3 className="font-sans text-[15.5px] font-semibold tracking-normal">{s.name}</h3>
                <p className="mt-1 text-[13.5px] text-muted">{s.examples}</p>
              </li>
            ))}
          </ul>
          <Link to="/industries/other-industries" className="link mt-8 inline-flex items-center gap-1.5">Other & specialist industries <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </section>
      <FinalCta title="Don't see your industry? Tell us about your data anyway." />
    </>
  );
}
