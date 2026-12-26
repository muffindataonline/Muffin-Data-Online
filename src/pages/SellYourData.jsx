import { Link } from "react-router-dom";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { SellForm } from "@/components/forms/SellForm";
import { ProcessSteps } from "@/components/sections/ProcessSteps";
import { ValueFactors } from "@/components/sections/ValueFactors";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { DATA_TYPES, EVALUATION_CHECKS } from "@/content/acquisition";
import { SITE } from "@/config/site";

const WHO = [
  "Multinational corporations and their business units",
  "Medium-sized companies and family businesses",
  "Small businesses and specialist firms",
  "Startups — including those winding down",
  "Research and educational institutions",
  "Companies with historical business records",
  "Companies that are closing or restructuring (via whoever holds authority)",
  "Companies with unique operational or specialist industry datasets",
];

export default function SellYourData() {
  return (
    <>
      <PageHero
        crumb="Sell your data"
        eyebrow="Business data licensing"
        title={<>Sell Your Company's Data <span className="text-gold-deep">to Muffin Data.</span></>}
        intro={<>
          <p>We are actively seeking eligible business datasets from companies worldwide.</p>
          <p className="mt-4">Whether your organisation has operational records, industrial information, professional workflows, historical business data or specialised datasets, we want to hear from you. Submit a description of your data and our team will assess whether it may qualify for a purchase opportunity.</p>
        </>}
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href="#form" arrow>Start your submission</Button>
          <Button to="/get-a-data-evaluation" variant="light">Just want an evaluation?</Button>
        </div>
      </PageHero>

      {/* Who can sell + what types */}
      <section className="section">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Who can sell" title="Companies of every size, in every country." intro="Any legitimate organisation that owns, controls or holds legal authority to provide the data it submits." />
            <Reveal className="mt-8"><CheckList items={WHO} /></Reveal>
          </div>
          <div>
            <SectionHeading eyebrow="What we consider" title="The types of data we evaluate." />
            <ul className="mt-8 flex flex-wrap gap-2">{DATA_TYPES.map((d) => <li key={d.t} className="chip !py-1.5">{d.t}</li>)}</ul>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">These categories describe our interests; they are not a list of datasets already approved for acquisition. <Link to="/what-data-we-buy" className="link">Data categories we review</Link> · <Link to="/industries" className="link">Industries</Link> · <Link to="/sell-data-to-ai-companies" className="link">Selling data for AI use</Link></p>
            <div className="card mt-8 p-6">
              <h3 className="font-sans text-base font-semibold tracking-normal">What we need to know first</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">You do not need to send raw files, customer records, employee records, passwords, system credentials or confidential documents for an initial assessment. A high-level description is enough to begin.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">Be ready to explain who owns the dataset, whether third-party contracts restrict its use, whether personal or sensitive information is included, how the data was collected and what permissions are available.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Use our <Link to="/insights/how-to-sell-your-company-data" className="link">guide to selling company data</Link> to prepare your submission. If you’re looking for a US buyer, see our <Link to="/data-buying-companies-usa" className="link">guide to data buying companies in the USA</Link> for ways to find and evaluate buyers.
              </p>
              <p className="mt-3 text-sm"><Link to="/monetize-business-data" className="link">Monetizing historical data</Link> · <Link to="/data-buying-companies" className="link">How to vet a data buyer</Link></p>
            </div>
          </div>
        </div>
      </section>

      {/* How we evaluate */}
      <section className="section border-y border-line bg-paper">
        <div className="container-x">
          <SectionHeading eyebrow="How we evaluate data" title="Rights first. Then quality, uniqueness and commercial value." intro="Every opportunity is assessed individually. We check:" />
          <ul className="mt-8 flex flex-wrap gap-2">{EVALUATION_CHECKS.map((c) => <li key={c} className="chip">{c}</li>)}</ul>
          <h3 className="mt-14 text-2xl">What determines the value of your company's data?</h3>
          <p className="mt-3 max-w-2xl text-[15.5px] text-muted">We don't publish fixed prices or run an automated valuation tool. The same quantity of data can have very different commercial value depending on rights, quality, uniqueness, usability and market demand.</p>
          <div className="mt-8"><ValueFactors /></div>
        </div>
      </section>

      {/* After submission */}
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="What happens after you submit" title="Our purchase process, step by step." intro="Each stage may need additional documentation. No purchase is confirmed until a written agreement is signed by authorised representatives of both parties." />
            <div className="mt-8 space-y-4">
              <div className="card p-6">
                <h3 className="font-sans text-base font-semibold tracking-normal">Our exclusivity policy</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">Qualifying purchases may include a 24-month exclusivity period covering only the specific dataset identified in the signed agreement. It never applies to submissions automatically.</p>
                <Link to="/exclusivity-agreement" className="link mt-3 inline-flex items-center gap-1 text-sm">24-month exclusivity <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
              </div>
              <div className="card p-6">
                <h3 className="flex items-center gap-2 font-sans text-base font-semibold tracking-normal"><Lock className="h-4 w-4 text-gold-deep" aria-hidden />Privacy and confidentiality</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">We use your submission only to evaluate the opportunity and respond. Detailed samples are shared only under a mutual NDA and an approved secure process. Never upload raw personal or confidential data through this form.</p>
                <Link to="/privacy-policy" className="link mt-3 inline-flex items-center gap-1 text-sm">Privacy policy <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
              </div>
            </div>
          </div>
          <ProcessSteps />
        </div>
      </section>

      {/* Form */}
      <section id="form" className="section scroll-mt-20 border-t border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <aside className="space-y-6">
            <SectionHeading eyebrow="Submit a data asset" title="Tell us about your data." intro="Around six minutes. Descriptions only — no raw data." />
            <PurchaseNotice />
            <p className="flex items-center gap-2 text-sm text-muted"><Mail className="h-4 w-4 text-gold-deep" aria-hidden />Prefer email? <a href={SITE.mailto} className="link">{SITE.email}</a></p>
          </aside>
          <SellForm />
        </div>
      </section>
    </>
  );
}
