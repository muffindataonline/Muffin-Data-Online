import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { ProcessSteps } from "@/components/sections/ProcessSteps";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { FinalCta } from "@/components/sections/FinalCta";
import { CheckList } from "@/components/ui/CheckList";
import { CTA } from "@/config/site";

export default function HowItWorks() {
  return (
    <>
      <PageHero
        crumb="How it works"
        parent={["Sell your data", "/sell-your-data"]}
        eyebrow="How it works"
        title={<>Seven stages, <span className="text-gold-deep">from submission to payment.</span></>}
        intro="Start with a metadata-only description. Identify who can authorize use, what the dataset covers and which restrictions need review before sharing records. Commercial terms apply only under a signed agreement."
      >
        <div className="mt-8"><Button to={CTA.sell.to} arrow>Start with stage 1</Button></div>
      </PageHero>
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className="sr-only">Acquisition stages</h2>
            <ProcessSteps />
          </div>
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-7">
              <h2 className="text-2xl">Documents you may need</h2>
              <CheckList className="mt-5" variant="dot" items={[
                "Evidence of ownership or authority to sell",
                "Relevant customer, supplier or platform contracts",
                "Existing licences and prior commitments",
                "Privacy notices and consents (where personal data is involved)",
                "Field names, date coverage and known gaps for the initial review",
                "Signed Data Ownership & Rights Declaration",
                "Mutual NDA before detailed samples",
              ]} />
            </div>
            <PurchaseNotice />
          </aside>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
