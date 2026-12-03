import { Link } from "react-router-dom";
import { FileSearch, ShieldCheck, Lock, BadgeCheck, Scale, Eye, ListChecks, Ban } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { FinalCta } from "@/components/sections/FinalCta";
import { EVALUATION_CHECKS, SPECIAL_CARE, NEVER_ACQUIRE } from "@/content/acquisition";

const PILLARS = [
  { i: FileSearch, t: "Provenance", d: "We ask where every dataset came from, how it was generated or collected, and whether that is documented." },
  { i: Scale, t: "Rights & ownership", d: "The seller must demonstrate ownership, control, licensing authority or other legal permission. Possession of a system is not enough." },
  { i: BadgeCheck, t: "Permissions & consent", d: "Where data relates to people, we check the lawful basis — consent, contract or a specific legal ground — under the laws that apply." },
  { i: Eye, t: "Privacy", d: "Personal data requires applicable legal review. Sensitive data requires additional safeguards. De-identification alone does not resolve every legal issue." },
  { i: Lock, t: "Security", d: "Samples and datasets move only under signed agreements, through approved secure processes, with access limited to people who need it." },
  { i: ListChecks, t: "Quality", d: "We assess accuracy, completeness, consistency and documentation, and record what we find in a written evaluation." },
  { i: ShieldCheck, t: "Confidentiality", d: "Submissions are treated as commercially confidential. Detailed discussions take place under a mutual NDA." },
  { i: Ban, t: "Responsible acquisition", d: "We decline data that is restricted, unlawfully obtained or that the seller cannot show it has the right to provide." },
];

export default function TrustGovernance() {
  return (
    <>
      <PageHero crumb="Trust & governance" eyebrow="Trust & governance" title={<>Responsible acquisition <span className="text-gold-deep">starts with rights.</span></>}
        intro="We want to buy data from legitimate sources only. Every opportunity is assessed for provenance, ownership, permissions, privacy, security, quality and confidentiality before any purchase is considered." />
      <section className="section">
        <div className="container-x">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(({ i: I, t, d }, n) => (
              <Reveal as="li" key={t} delay={(n % 4) * 0.04} className="card h-full p-6"><I aria-hidden className="h-6 w-6 text-gold-deep" /><h2 className="mt-4 text-xl">{t}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{d}</p></Reveal>
            ))}
          </ul>
        </div>
      </section>
      <section className="section border-y border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div><SectionHeading title="What we evaluate" /><ul className="mt-6 flex flex-wrap gap-2">{EVALUATION_CHECKS.map((c) => <li key={c} className="chip">{c}</li>)}</ul></div>
          <div><SectionHeading title="Requires special care" /><CheckList className="mt-6" variant="dot" items={SPECIAL_CARE} /></div>
          <div><SectionHeading title="Never acquired" /><CheckList className="mt-6" variant="cross" items={NEVER_ACQUIRE} /></div>
        </div>
      </section>
      <section className="section">
        <div className="container-x max-w-3xl">
          <SectionHeading title="Certifications and compliance" />
          <div className="mt-6 space-y-4 text-[16px] leading-relaxed text-ink/80">
            <p>We design our process around applicable data protection law, but we do not claim GDPR compliance certification, ISO 27001, SOC 2 or any other certification. If we obtain a certification in future, we will say so here with evidence.</p>
            <p>Our purchase agreements and policies are drafts that must be reviewed by qualified legal counsel for each jurisdiction before use. Read our <Link to="/data-acquisition-policy" className="link">Data Acquisition Policy</Link>, <Link to="/data-submission-terms" className="link">Data Submission Terms</Link> and <Link to="/privacy-policy" className="link">Privacy Policy</Link>.</p>
            <p>To raise a privacy concern or request, use our <Link to="/contact#form" state={{ prefill: { topic: "privacy" } }} className="link">contact form</Link>.</p>
            <p>Supplying data from the United States? Read our <Link to="/us-data-protection" className="link">US data protection considerations</Link>.</p>
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
