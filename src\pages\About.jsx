import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FinalCta } from "@/components/sections/FinalCta";

const VALUES = [
  { t: "Individual evaluation", d: "Start with the dataset, the rights available and the proposed use. Any transaction requires written terms." },
  { t: "International enquiries", d: "Eligibility depends on permitted use, applicable requirements and commercial fit." },
  { t: "Transparent terms", d: "Any price, rights and exclusivity are set out in the signed agreement." },
  { t: "Responsible about rights", d: "Ownership and privacy come before price — always." },
  { t: "Long-term relationships", d: "We want to work with sellers again as new eligible data assets emerge." },
];

export default function About() {
  return (
    <>
      <PageHero crumb="About us" eyebrow="About Muffin Data" title={<>Enterprise data <span className="text-gold-deep">acquisition, licensing and sourcing.</span></>}
        intro="Muffin Data specializes in enterprise data acquisition, licensing and sourcing for artificial intelligence development." />
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal className="space-y-5 text-[17.5px] leading-relaxed text-ink/80">
            <p>We believe valuable business information should have a transparent commercial pathway when it can be shared and licensed responsibly.</p>
            <p>We explore direct acquisition, licensing or authorized partnership arrangements where the facts and contracts support them. Each transaction depends on individual evaluation, ownership, permitted use, suitability and applicable requirements.</p>
            <p>Before proceeding, confirm who can sign, which rights the agreement covers and whether any conditions apply.</p>
          </Reveal>
          <ul className="space-y-3">
            {VALUES.map((v) => <li key={v.t} className="card p-5"><h2 className="font-sans text-[16px] font-semibold tracking-normal">{v.t}</h2><p className="mt-1 text-sm text-muted">{v.d}</p></li>)}
          </ul>
        </div>
      </section>
      <section className="section border-t border-line">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div>
            <h2 className="text-2xl">What Muffin Data does</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-muted">Muffin Data evaluates eligible proprietary datasets for AI development. Begin with the type of data, dates covered, ownership and permitted uses. <Link to="/data-acquisition-policy" className="link">Our purchase policy</Link></p>
          </div>
          <div>
            <h2 className="text-2xl">Datasets we consider</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-muted">Operational, industrial, financial-workflow, support, research and specialist records from companies across industries and countries. <Link to="/what-data-we-buy" className="link">What data we buy</Link> · <Link to="/industries" className="link">Industries</Link></p>
          </div>
          <div>
            <h2 className="text-2xl">How to contact us</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-muted">Start with a high-level description through a <Link to="/get-a-data-evaluation" className="link">data assessment request</Link> — no raw files needed — or email <a href="mailto:hello@muffindata.online" className="link">hello@muffindata.online</a>.</p>
          </div>
        </div>
      </section>
      <section className="section border-t border-line bg-paper">
        <div className="container-x max-w-3xl">
          <SectionHeading title="Our official website" />
          <p className="mt-5 text-[16px] leading-relaxed text-ink/80">The official website of Muffin Data, the business data acquisition company described here, is <strong>muffindata.online</strong>, and our contact address is hello@muffindata.online. Muffin Data is not affiliated with other businesses that use similar names, including the separate Muffin Data presence at muffindata.com.</p>
        </div>
      </section>
      <section className="section border-t border-line bg-paper">
        <div className="container-x max-w-3xl">
          <SectionHeading title="What we don't claim" />
          <p className="mt-5 text-[16px] leading-relaxed text-ink/80">We don't display client logos, partner badges, testimonials or certifications we haven't earned.</p>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
