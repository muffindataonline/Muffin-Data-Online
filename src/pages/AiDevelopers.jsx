import { PageHero } from "@/components/ui/PageHero";
import { CheckList } from "@/components/ui/CheckList";
import { AiDeveloperForm } from "@/components/forms/AiDeveloperForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { IndustryGrid } from "@/components/sections/IndustryGrid";

export default function AiDevelopers() {
  return (
    <>
      <PageHero crumb="AI developers" eyebrow="For AI developers" title={<>Tell us the data <span className="text-gold-deep">your models need.</span></>}
        intro="Muffin Data acquires eligible business data directly from companies across industries and countries. If you build or evaluate AI systems, share your dataset requirements and we'll explore whether our sourcing capabilities can support them." />
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.8fr]">
          <aside className="space-y-10">
            <div>
              <SectionHeading title="What we can discuss" />
              <CheckList className="mt-6" items={["Requirements across modalities, industries and languages", "Provenance and rights standards for sourced data", "Exclusive and non-exclusive arrangements", "Custom sourcing from data owners in specific sectors"]} />
            </div>
            <div className="rounded-md border border-champagne bg-champagne-soft p-6 text-[15px] leading-relaxed">
              <h2 className="text-xl">No ready-made catalogue — yet</h2>
              <p className="mt-2 text-ink/80">We don't present an off-the-shelf dataset catalogue. We source from data owners against real requirements, so telling us what you need helps us prioritise acquisitions.</p>
            </div>
          </aside>
          <AiDeveloperForm />
        </div>
      </section>
      <section className="section border-t border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="Sourcing domains" title="Industries we source from." />
          <div className="mt-10"><IndustryGrid showAssets /></div>
        </div>
      </section>
    </>
  );
}
