import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { ValueFactors } from "@/components/sections/ValueFactors";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { FinalCta } from "@/components/sections/FinalCta";
import { KEY_STATEMENTS, SPECIAL_CARE } from "@/content/acquisition";
import { CTA } from "@/config/site";

const AFTER = [
  "You tell us about your company and data asset.",
  "We review the opportunity.",
  "We assess rights, provenance, quality, volume, uniqueness and suitability.",
  "We discuss the potential commercial value.",
  "We issue a purchase proposal where appropriate.",
  "Both parties negotiate and sign a written purchase and licensing agreement.",
  "The agreed dataset is delivered through an approved secure process.",
  "Payment takes place according to the signed agreement.",
];

const POLICY = [
  { t: "We seek eligible business datasets", d: "From companies in any industry and any country, subject to applicable law." },
  { t: "We assess each opportunity individually", d: "There is no automatic acceptance and no automated offer." },
  { t: "We may make purchase offers", d: "Where a dataset meets our commercial, legal and technical requirements." },
  { t: "Pricing depends on multiple factors", d: "We do not advertise fixed prices, guaranteed acceptance or guaranteed payment before terms are agreed." },
  { t: "The seller must have the necessary rights", d: "Ownership, control, licensing authority or other legal permission — demonstrated, not assumed." },
  { t: "Purchases are governed by written agreements", d: "Signed by authorised representatives of both parties." },
  { t: "Accepted purchases may include 24-month exclusivity", d: "Limited to the specific dataset identified in the agreement." },
  { t: "Payment is governed by the signed agreement", d: "Price, schedule and conditions are set out in each individual contract." },
];

export default function DataAcquisitionPolicy() {
  return (
    <>
      <PageHero
        crumb="Our purchase policy"
        parent={["Sell your data", "/sell-your-data"]}
        eyebrow="Data acquisition policy"
        title={<>We Buy Eligible Business Data — <span className="text-gold-deep">Directly From Its Owners.</span></>}
        intro={<>
          <p>Muffin Data is actively seeking eligible business data assets from companies around the world. We aim to make the data acquisition process straightforward, transparent and commercially attractive.</p>
          <p className="mt-4">Businesses can submit information about their data assets for an initial assessment. Where a dataset meets our commercial, legal and technical requirements, we may make a purchase proposal. Our objective is to establish direct acquisition relationships with companies and create a reliable route for eligible business data to enter the AI data ecosystem.</p>
        </>}
      >
        <div className="mt-8"><Button to={CTA.sell.to} arrow>Sell your data</Button></div>
      </PageHero>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="After you submit" title="What happens after you submit your data?" />
            <ol className="mt-8 space-y-3">
              {AFTER.map((s, i) => (
                <Reveal as="li" key={s} className="flex gap-4 rounded-md border border-line bg-paper p-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold text-[13px] font-medium">{i + 1}</span><span className="pt-0.5 text-[15.5px]">{s}</span></Reveal>
              ))}
            </ol>
            <Link to="/how-it-works" className="link mt-6 inline-flex items-center gap-1.5">The seven-stage process in detail <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <div className="space-y-6">
            <div className="rounded-md border-2 border-gold bg-champagne-soft p-7">
              <h2 className="text-2xl">Important</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed">Submitting an enquiry does not itself constitute a sale, purchase commitment, transfer of ownership, grant of licence or exclusivity agreement.</p>
              <p className="mt-3 text-[15.5px] font-semibold leading-relaxed">A purchase is confirmed only through a written agreement signed by the authorised parties.</p>
            </div>
            <div className="card p-7">
              <h2 className="text-2xl">Our commitments to sellers</h2>
              <CheckList className="mt-5" items={KEY_STATEMENTS} />
            </div>
          </div>
        </div>
      </section>

      <section className="section border-y border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="Policy" title="Our purchase policy at a glance." />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {POLICY.map((p) => <li key={p.t} className="rounded-md border border-line bg-canvas/50 p-5"><h3 className="font-sans text-[15.5px] font-semibold tracking-normal">{p.t}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted">{p.d}</p></li>)}
          </ul>
        </div>
      </section>

      <section id="valuation" className="section scroll-mt-20">
        <div className="container-x">
          <SectionHeading eyebrow="Pricing" title="What determines the value of your company's data?" intro="Every dataset is priced individually. These are the factors we weigh — in plain English." />
          <div className="mt-10"><ValueFactors /></div>
          <p className="mt-6 max-w-3xl text-[15px] text-muted">The same quantity of data can have very different commercial value depending on rights, quality, uniqueness, usability and market demand. That's why we do not display guaranteed prices or an automated tool that suggests every dataset has a predetermined value.</p>
        </div>
      </section>

      <section id="rights" className="section scroll-mt-20 border-t border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Data rights & eligibility" title="The seller must be able to demonstrate the right to sell." intro="Owning the device, software account, database or business premises does not automatically grant rights over every record stored there. The company must disclose relevant restrictions." />
            <p className="mt-6 text-[15px] text-muted">De-identification helps, but does not by itself resolve every legal issue.</p>
          </div>
          <div className="card p-7">
            <h3 className="text-xl">Records requiring special care</h3>
            <ul className="mt-5 flex flex-wrap gap-2">{SPECIAL_CARE.map((c) => <li key={c} className="chip">{c}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="section bg-night text-white">
        <div className="container-x grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-gold">24-month exclusivity</p>
            <h2 className="mt-3 text-[2rem] !text-white sm:text-[2.6rem]">Accepted purchases may include 24-month exclusivity.</h2>
            <p className="mt-4 max-w-2xl text-white/70">When Muffin Data purchases a dataset under a signed agreement that includes exclusivity, the seller must not sell, license, transfer, distribute or otherwise commercially provide the same purchased dataset to another company or third party for 24 months from the agreed commencement date.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Button to="/exclusivity-agreement" arrow>Exclusivity explained</Button>
            <PurchaseNotice dark />
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
