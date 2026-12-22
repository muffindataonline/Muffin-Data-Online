import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { IndustryGrid } from "@/components/sections/IndustryGrid";
import { ValueFactors } from "@/components/sections/ValueFactors";
import { ToolsPicker } from "@/components/sections/ToolsPicker";
import { FinalCta } from "@/components/sections/FinalCta";
import { DATA_TYPES, NEVER_ACQUIRE } from "@/content/acquisition";
import { CTA } from "@/config/site";

export default function WhatDataWeBuy() {
  return (
    <>
      <PageHero
        crumb="What data we buy"
        parent={["Sell your data", "/sell-your-data"]}
        eyebrow="What data we buy"
        title={<>Business data, <span className="text-gold-deep">organised by type and domain.</span></>}
        intro="Explore enterprise dataset categories, from historical maintenance records to support workflows. The examples describe material for individual review, subject to ownership, permitted use and commercial fit."
      >
        <div className="mt-8"><Button to={CTA.sell.to} arrow>Sell your data</Button></div>
      </PageHero>

      <section className="border-b border-line bg-champagne-soft">
        <div className="container-x flex gap-4 py-6 text-[15px] leading-relaxed text-ink/80">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-deep" aria-hidden />
          <p><strong>Categories are not approvals.</strong> The list below shows the types of data we are interested in. It is not a catalogue of datasets we have approved for acquisition, and no dataset is approved until it has passed our evaluation and a written agreement has been signed.</p>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHeading eyebrow="By data type" title="Fourteen categories we consider." />
          <div id="historical-operational-data" className="card mt-6 max-w-3xl p-6">
            <h3 className="text-xl">Historical enterprise operational data</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">Examples include production shifts, maintenance work orders and logistics milestones. Describe the years covered, what each entry represents, system changes and gaps. Keep source records and private identifiers internal.</p>
          </div>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DATA_TYPES.map((d, i) => (
              <Reveal as="li" key={d.t} delay={(i % 3) * 0.04} id={d.t.toLowerCase().replace(/[^a-z]+/g, "-")} className="card h-full scroll-mt-28 p-6">
                  <span className="font-mono text-[12px] text-gold-deep">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-1 text-xl">{d.t}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{d.d}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">{d.e.map((x) => <li key={x} className="chip !text-[12px]">{x}</li>)}</ul>
                </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section id="tools" aria-labelledby="tools-h" className="scroll-mt-20 bg-champagne-soft py-20 sm:py-28">
        <div className="container-x">
          <p className="eyebrow mb-4">Linked work is worth more</p>
          <h2 id="tools-h" className="max-w-4xl text-[2.2rem] leading-[1.05] sm:text-[3.2rem]">Your tools already hold a dataset.</h2>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-ink/70">A request arrives by email, becomes a task, gets discussed in chat, produces a document and ends in an invoice. When records from each step can be linked, the dataset shows how work actually flows. Select the platforms your team has used.</p>
          <div className="mt-12"><ToolsPicker /></div>
        </div>
      </section>

      <section className="section border-y border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="By business domain" title="Industry-specific data assets." intro="Each industry page lists the data assets we're interested in, ownership considerations and how we evaluate them." />
          <div className="mt-10"><IndustryGrid showAssets /></div>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <SectionHeading eyebrow="Valuation" title="What determines the value of your company's data?" />
            <div className="mt-8"><ValueFactors /></div>
          </div>
          <div className="card self-start p-7">
            <h2 className="text-2xl">Data we never acquire</h2>
            <CheckList className="mt-5" variant="cross" items={NEVER_ACQUIRE} />
            <p className="mt-5 text-sm text-muted">See <Link to="/trust-governance" className="link">Trust &amp; governance</Link> for how we handle personal and sensitive information.</p>
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
