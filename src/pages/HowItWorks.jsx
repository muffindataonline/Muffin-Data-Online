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
        intro="A structured, transparent acquisition process. Each stage may require additional documentation, and no purchase is confirmed until a written agreement is signed by authorised representatives of both parties."
      >
        <div className="mt-8"><Button to={CTA.sell.to} arrow>Start with stage 1</Button></div>
      </PageHero>
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <ProcessSteps />
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-7">
              <h2 className="text-2xl">Documents you may need</h2>
              <CheckList className="mt-5" variant="dot" items={[
                "Evidence of ownership or authority to sell",
                "Relevant customer, supplier or platform contracts",
                "Existing licences and prior commitments",
                "Privacy notices and consents (where personal data is involved)",
                "Schema, data dictionary or sample description",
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
