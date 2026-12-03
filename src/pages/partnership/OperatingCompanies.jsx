import { PartnershipTemplate } from "./PartnershipTemplate";

export default function OperatingCompanies() {
  return (
    <PartnershipTemplate
      crumb="Operating companies" eyebrow="For operating companies" stage="operating"
      title={<>A new revenue stream from your data — <span className="text-gold-deep">without raising capital.</span></>}
      intro="If your organisation has several years of records in tools like email, document storage, CRM or accounting software, selling us a copy can bring in revenue without giving up equity or touching day-to-day operations."
      blocks={[
        {
          heading: "Selling your data compared with raising capital", kind: "compare",
          compare: {
            left: "Selling us your data", right: "Raising equity",
            rows: [
              ["No shares or board seats given up", "Ownership is diluted"],
              ["Based on records you already have", "Based on future promises"],
              ["Weeks, not months, to agree", "Months of pitching and diligence"],
              ["You agree scope and price", "Investors gain influence over decisions"],
            ],
          },
        },
        {
          heading: "All your data — your identity kept confidential",
          intro: "We take all of your company's data, turn it into data points and pay you according to the data points. Your company's name is never disclosed.",
          kind: "grid",
          items: [
            { t: "All your records", d: "We take the full range of data across your systems — past and present — not just a slice." },
            { t: "No live system access", d: "Your administrator authorises a one-time, read-only export. We never hold ongoing access." },
            { t: "People protected", d: "Personal and client identifiers are removed or tokenised before any AI is trained on it." },
          ],
        },
        {
          heading: "Sold quietly, with your name kept private", kind: "checklist",
          items: [
            { t: "Your name stays with us", d: "Our partner AI brains see data points — never who you are, unless you agree otherwise." },
            { t: "Rights checked first", d: "We confirm who can approve the sale and whether any contract or law restricts it." },
            { t: "People removed before anyone else sees it", d: "Personal and client details are removed or tokenised, and re-identification risk is tested." },
          ],
        },
        {
          heading: "We do the work", kind: "steps",
          items: [
            { t: "Quote", d: "Free and confidential, based on what you tell us." },
            { t: "Agreement", d: "Scope, price and payment in writing." },
            { t: "Export", d: "Read-only, authorised by your administrator." },
            { t: "Preparation", d: "De-identification, testing and packaging." },
            { t: "Payment", d: "Within 7 weeks — or the proposal is declined." },
          ],
        },
      ]}
      faqTitle="Questions operating companies ask"
      faqs={[
        { id: "op-staff", q: "Do we need to tell our employees?", a: "Often yes, depending on what your employment terms and privacy notices say. We help you check this during the rights review and can suggest wording for a notice if one is needed." },
        { id: "op-clients", q: "What about our clients' confidentiality?", a: "Client identifiers are removed or tokenised, sensitive matters can be excluded entirely, and we review client contracts for restrictions before proposing scope. Some data may not be suitable — we'll tell you if so." },
        { id: "op-time", q: "How much of our team's time will it take?", a: "Typically a few short calls with a decision-maker, plus some help from whoever administers your systems to authorise the export." },
        { id: "op-tax", q: "How is income from selling data treated for tax?", a: "It's usually business income, but treatment depends on your structure and country. We document the sale properly and recommend you confirm the treatment with your accountant." },
      ]}
    />
  );
}
