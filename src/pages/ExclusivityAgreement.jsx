import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { FaqList, ALL_FAQS } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { EXCLUSIVITY_TERMS, EXCLUSIVITY_CONDITIONS, EXCLUSIVITY_DISTINCTIONS } from "@/content/acquisition";

const FAQ_IDS = ["exclusivity", "resell", "scope", "start", "already-licensed", "non-exclusive"];

export default function ExclusivityAgreement() {
  return (
    <>
      <PageHero
        crumb="24-month exclusivity"
        parent={["Sell your data", "/sell-your-data"]}
        eyebrow="Exclusivity & purchase agreements"
        title={<>Our 24-Month Exclusive <span className="text-gold-deep">Data Acquisition Agreement.</span></>}
        intro={<>
          <p>For qualifying data purchases, Muffin Data may offer an exclusive acquisition arrangement.</p>
          <p className="mt-4">Under this arrangement, the seller agrees that the specific dataset identified in the signed purchase agreement will not be sold, licensed, transferred or commercially supplied to another buyer during the agreed 24-month exclusivity period. This allows Muffin Data to acquire data assets with greater commercial certainty while offering the seller a direct and clearly defined purchase opportunity.</p>
        </>}
      />

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="When it applies" title="Exclusivity is never automatic." intro="The 24-month restriction does not apply to data submitted through this website. It applies only when all of the following are true:" />
            <Reveal className="mt-8"><CheckList items={EXCLUSIVITY_CONDITIONS} /></Reveal>
          </div>
          <div className="rounded-md border-2 border-gold bg-champagne-soft p-7 sm:p-9">
            <h2 className="text-2xl">When does the 24 months start?</h2>
            <p className="mt-4 text-[15.5px] leading-relaxed">On the commencement date specifically agreed in the signed purchase agreement — normally tied to completion of the purchase and payment conditions. An enquiry, evaluation, NDA or proposal never starts the period.</p>
          </div>
        </div>
      </section>

      <section className="section border-y border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="Critical distinctions" title="What exclusivity is — and what it isn't." />
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {EXCLUSIVITY_DISTINCTIONS.map((d) => (
              <li key={d.k} className="rounded-md border border-line bg-canvas/50 p-5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-[13px] font-medium text-gold">{d.k}</span>
                <h3 className="mt-4 text-lg">{d.t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{d.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading eyebrow="Agreement terms" title="Every exclusive agreement clearly defines:" intro="Muffin Data will never seek an unlimited restriction on every present and future dataset of a company." />
            <p className="mt-6 text-[15px] leading-relaxed text-muted">A blanket restriction is not enforceable in every country or industry. Our agreements are reviewed by qualified legal counsel for the relevant jurisdictions, including competition, data protection, intellectual property, contract and commercial law. Sellers should take their own independent legal advice.</p>
          </div>
          <ol className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {EXCLUSIVITY_TERMS.map((t, i) => (
              <li key={t} className="flex gap-3 border-b border-line pb-3 text-[15px]"><span className="w-6 shrink-0 text-right text-[13px] font-medium text-gold-deep">{i + 1}.</span>{t}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section border-t border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <SectionHeading eyebrow="Questions" title="Exclusivity FAQs" />
            <div className="mt-8 flex flex-col gap-3">
              <Button to="/sell-your-data" arrow>Sell your data</Button>
              <Link to="/insights/data-exclusivity-explained" className="link text-sm">Read: data exclusivity explained</Link>
            </div>
          </div>
          <div>
            <FaqList items={FAQ_IDS.map((id) => ALL_FAQS.find((f) => f.id === id))} />
            <PurchaseNotice className="mt-8" />
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
