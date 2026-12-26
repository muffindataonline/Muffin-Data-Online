import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FinalCta } from "@/components/sections/FinalCta";

const VALUES = [
  { t: "A serious buyer", d: "We exist to acquire business data. We evaluate carefully and put every deal in writing." },
  { t: "Open to every company", d: "Different sizes, industries and countries. Data is assessed on its merits." },
  { t: "Transparent terms", d: "No hidden conditions, no guaranteed-price promises, clear exclusivity." },
  { t: "Responsible about rights", d: "Ownership and privacy come before price — always." },
  { t: "Long-term relationships", d: "We want to work with sellers again as new eligible data assets emerge." },
];

export default function About() {
  return (
    <>
      <PageHero crumb="About us" eyebrow="About Muffin Data" title={<>A global business <span className="text-gold-deep">data acquisition company.</span></>}
        intro="Muffin Data is building a global business focused on acquiring and connecting eligible company data assets with the growing needs of the AI industry." />
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal className="space-y-5 text-[17.5px] leading-relaxed text-ink/80">
            <p>We believe valuable business information should have a transparent commercial pathway when it can be shared and licensed responsibly.</p>
            <p>Our objective is to work directly with companies across industries and countries, assess the value of their data assets, and establish structured acquisition relationships.</p>
            <p>We want companies to approach Muffin Data directly, rather than automatically taking their data opportunities to multiple intermediaries — and to find a buyer that is clear about price, rights and exclusivity from the start.</p>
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
            <p className="mt-3 text-[15.5px] leading-relaxed text-muted">Muffin Data evaluates eligible business datasets that companies own or are authorized to provide, and where a dataset qualifies, buys or licenses it under a signed written agreement. Acquired datasets may then be supplied, under written agreements, to AI developers and other qualified data buyers for permitted uses. <Link to="/data-acquisition-policy" className="link">Our purchase policy</Link></p>
          </div>
          <div>
            <h2 className="text-2xl">Datasets we consider</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-muted">Operational, industrial, financial-workflow, support, research and specialist records from companies across industries and countries. <Link to="/what-data-we-buy" className="link">Data categories we review</Link> · <Link to="/industries" className="link">Industries</Link></p>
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
