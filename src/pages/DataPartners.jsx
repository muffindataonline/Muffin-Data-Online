import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { CheckList } from "@/components/ui/CheckList";
import { PartnerForm } from "@/components/forms/PartnerForm";
import { SectionHeading } from "@/components/ui/SectionHeading";

const WHO = ["Data collection providers", "Annotation and labelling companies", "Data processing and preparation firms", "Research institutions", "Industry associations and networks", "Consultants and advisers with access to data owners"];
const EXPECT = ["Documented consent and rights processes", "Clear provenance for every dataset", "Appropriate security and access controls", "Honest quality assurance", "Compliance with the laws where you operate"];

/** Ways to work together. Describes what a partnership can cover — not existing partners. */
const WAYS = [
  { t: "Sourcing partners", d: "Collection providers, aggregators and data companies that hold — or can obtain — the rights to supply specific datasets. We evaluate each dataset like any other acquisition." },
  { t: "Service partners", d: "Annotation, de-identification and preparation firms that help turn an approved copy into a delivery-ready dataset under our standards." },
  { t: "Introducers", d: "Advisers, associations and networks that know data owners. Any introduction fee is agreed in writing before an introduction is made, and disclosed to the data owner." },
  { t: "Data buyers", d: "AI developers and organisations looking for specific business datasets.", link: ["Share your requirements", "/ai-developers"] },
];

const STEPS = [
  "Tell us what you can source, prepare or introduce, and from where",
  "We check fit against current demand and our rights standards",
  "If there is a fit, we review your consent, provenance and security processes",
  "Roles, responsibilities, fees and data handling are agreed in a written agreement",
];

const WONT = [
  "Buy or resell personal data about consumers",
  "Accept data obtained without the rights to supply it, or in breach of a website's or platform's terms",
  "Treat an application as a partnership — nothing is agreed until it is in writing",
  "Name partners publicly without their written consent",
];

export default function DataPartners() {
  return (
    <>
      <PageHero crumb="Data partners" eyebrow="Data partners" title={<>Collaborate with Muffin Data <span className="text-gold-deep">on responsible data sourcing.</span></>}
        intro="Muffin Data buys eligible business data from the companies that own it and supplies it, under written agreements, to AI developers and other qualified data buyers. We also work with organisations that can source, prepare or introduce data responsibly — if that's you, we'd like to hear from you." />

      <section className="section">
        <div className="container-x">
          <SectionHeading eyebrow="Ways to work together" title="Four kinds of data partnership." />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WAYS.map((w) => (
              <li key={w.t} className="card p-6">
                <h3 className="font-sans text-[16px] font-semibold tracking-normal">{w.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{w.d}</p>
                {w.link && <Link to={w.link[1]} className="link mt-3 inline-block text-sm font-semibold">{w.link[0]}</Link>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section border-t border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="How it starts" title="From application to written agreement." />
            <ol className="mt-6 space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className="flex gap-4 text-[15.5px] leading-relaxed text-ink/80">
                  <span className="font-mono text-[13px] text-gold-deep">{String(i + 1).padStart(2, "0")}</span>{s}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <SectionHeading eyebrow="Our limits" title="What we won't do." />
            <CheckList className="mt-6" items={WONT} variant="cross" />
            <p className="mt-6 text-sm text-muted">Read our <Link to="/trust-governance" className="link">trust and governance approach</Link> and <Link to="/data-acquisition-policy" className="link">purchase policy</Link>.</p>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.8fr]">
          <aside className="space-y-10">
            <div><SectionHeading title="Who we partner with" /><CheckList className="mt-6" items={WHO} /></div>
            <div><SectionHeading title="What we expect" /><CheckList className="mt-6" items={EXPECT} /></div>
            <p className="text-sm text-muted">Partnership applications are reviewed individually. Submitting an application does not create a partnership, commitment or exclusivity; any collaboration is agreed in writing.</p>
          </aside>
          <PartnerForm />
        </div>
      </section>
    </>
  );
}
