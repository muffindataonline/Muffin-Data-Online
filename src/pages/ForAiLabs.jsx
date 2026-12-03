import { FileCheck2, Layers, Fingerprint, RefreshCcw, Target, FlaskConical, Bot, Search, ClipboardList, ShieldAlert } from "lucide-react";
import { Manifest } from "@/components/sections/Manifest";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";

const offer = [
  { icon: Layers, title: "Real professional workflows", body: "Multi-system records from operating businesses — correspondence, documents, tickets and outcomes that describe the same piece of work from several angles." },
  { icon: FileCheck2, title: "Documented rights", body: "Each dataset comes with a record of the contributing organisation's authorisation and the scope it agreed to, so provenance questions have answers." },
  { icon: Fingerprint, title: "De-identified by design", body: "Direct identifiers are removed or consistently pseudonymised, and sensitive categories are screened out, before you ever receive a file." },
  { icon: RefreshCcw, title: "Refreshable sources", body: "Where contributors agree, newer slices of the same sources can be licensed later — useful for evaluation sets that need to stay current." },
];

const uses = [
  { icon: Target, title: "Domain fine-tuning", body: "Adapt models to legal, accounting, finance, healthcare-operations or professional-services language and reasoning." },
  { icon: FlaskConical, title: "Evaluation & benchmarks", body: "Build held-out test sets from realistic tasks that never appeared on the public internet." },
  { icon: Bot, title: "Agents & workflow automation", body: "Study multi-step processes — request, clarification, action, outcome — to train and test agentic systems." },
  { icon: Search, title: "Retrieval & search testing", body: "Stress-test retrieval pipelines on messy, real-world document collections and email threads." },
];

const terms = [
  "Use is limited to AI research, development and evaluation as agreed in writing",
  "No attempt to re-identify any individual or contributing organisation",
  "No publication, resale or redistribution of the dataset",
  "Appropriate security controls, with prompt notice of any incident",
  "Deletion or return of data at the end of the licence term where agreed",
];

export default function AiDevelopers() {
  return (
    <>
      <PageHero
        crumb="For AI developers"
        eyebrow="For AI developers & researchers"
        title={<>Licensed, de-identified data from <span className="text-gold-deep">real organisations at work.</span></>}
        intro="We source operational datasets from established organisations that have chosen to license them — with rights documented, identifiers removed and scope agreed in writing."
        aside={
          <div className="card p-7">
            <ClipboardList className="h-6 w-6 text-gold-deep" aria-hidden />
            <p className="mt-4 font-display text-xl">Tell us what you're building</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">Share the domains, data types, languages and volumes you need. We'll tell you honestly what's available, what could be sourced and what isn't realistic.</p>
            <Button to="/contact?topic=buyer" arrow className="mt-6 w-full">Contact our data team</Button>
          </div>
        }
      />

      <section className="border-y border-line bg-paper py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="What we provide" title="Data that's hard to find, and easier to defend." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {offer.map((o, i) => (
              <Reveal key={o.title} delay={i * 0.05}>
                <article className="flex h-full gap-5 rounded-lg border border-line bg-canvas/50 p-7">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-paper text-gold-deep ring-1 ring-line"><o.icon className="h-5 w-5" aria-hidden /></span>
                  <div><h3 className="text-xl">{o.title}</h3><p className="mt-2 text-[15px] leading-relaxed text-muted">{o.body}</p></div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Common use cases" title="Where teams put this data to work." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {uses.map((u, i) => (
              <Reveal key={u.title} delay={i * 0.05}>
                <article className="h-full rounded-lg border border-line bg-paper p-6">
                  <u.icon className="h-6 w-6 text-gold-deep" aria-hidden />
                  <h3 className="mt-5 font-sans text-base font-semibold tracking-normal">{u.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{u.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-paper py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-2 lg:items-start">
          <div>
            <SectionHeading eyebrow="Licensee commitments" title="Every licence comes with responsibilities." intro="Contributing organisations trust us to choose licensees carefully. We vet each licensee, and these commitments are written into every agreement." />
          </div>
          <Reveal delay={0.1}>
            <div className="rounded-lg bg-ink p-8 text-white sm:p-10">
              <ShieldAlert className="h-7 w-7 text-champagne" aria-hidden />
              <ul className="mt-6 space-y-4">
                {terms.map((t) => <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-white/85"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{t}</li>)}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:items-start">
          <div>
            <p className="eyebrow mb-4">Every dataset ships with a manifest</p>
            <h2 className="text-[2rem] leading-tight sm:text-[2.6rem]">Provenance you can show your own legal team.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink/70">Each dataset comes with a record of the contributing organisation's authorisation, the agreed scope and the safeguards it passed.</p>
          </div>
          <Manifest id="MD-0147" scope="legal-correspondence · 2016–2024" />
        </div>
      </section>

      <FinalCta title="Looking for data your models haven't seen?" cta="Start a conversation" to="/contact?topic=buyer" />
    </>
  );
}
