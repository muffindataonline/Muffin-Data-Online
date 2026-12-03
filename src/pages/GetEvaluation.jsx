import { PageHero } from "@/components/ui/PageHero";
import { CheckList } from "@/components/ui/CheckList";
import { EvaluationForm } from "@/components/forms/EvaluationForm";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { ValueFactors } from "@/components/sections/ValueFactors";
import { SectionHeading } from "@/components/ui/SectionHeading";

export default function GetEvaluation() {
  return (
    <>
      <PageHero
        crumb="Get a data evaluation"
        parent={["Sell your data", "/sell-your-data"]}
        eyebrow="Data evaluation"
        title={<>Get your data evaluated <span className="text-gold-deep">by a person, not an algorithm.</span></>}
        intro="Not sure whether your data is worth selling? Tell us about it. We'll review it individually and tell you honestly whether it may qualify for a purchase opportunity — and what would affect its value."
      />
      <section id="form" className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.8fr]">
          <aside className="space-y-8">
            <div>
              <h2 className="text-2xl">What you'll get</h2>
              <CheckList className="mt-5" items={[
                "An initial view of eligibility and fit",
                "The questions we'd need answered on rights and permissions",
                "The factors most likely to affect value",
                "A recommendation on whether to proceed to a full submission",
              ]} />
            </div>
            <div>
              <h2 className="text-2xl">What you won't get</h2>
              <CheckList className="mt-5" variant="cross" items={["An instant or automated valuation", "A guaranteed price or purchase offer", "Any obligation to sell"]} />
            </div>
            <PurchaseNotice />
          </aside>
          <EvaluationForm />
        </div>
      </section>
      <section className="section border-t border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="Valuation factors" title="What determines the value of your company's data?" intro="Value depends on many factors together. Volume alone rarely decides it." />
          <div className="mt-10"><ValueFactors /></div>
        </div>
      </section>
    </>
  );
}
