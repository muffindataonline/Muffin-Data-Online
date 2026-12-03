import { PartnershipTemplate } from "./PartnershipTemplate";

export default function ClosingCompanies() {
  return (
    <PartnershipTemplate
      crumb="Closing or closed companies" eyebrow="Closing or closed companies" stage="closing"
      title={<>Before you delete your workspaces, <span className="text-gold-deep">find out what they're worth.</span></>}
      intro="Winding down is hard enough. But the email, documents and tickets your team created may have real value to AI developers — and once a workspace is deleted, it can't be licensed."
      blocks={[
        {
          heading: "Six things to do before any tool is shut down", kind: "grid",
          items: [
            { t: "Keep one admin account", d: "Make sure someone retains admin access to every key tool until an export is done." },
            { t: "Export before you cancel", d: "Cancelling a subscription can trigger deletion. Export first, then cancel." },
            { t: "Downgrade instead of deleting", d: "A cheaper plan usually keeps history intact for a fraction of the cost." },
            { t: "Keep departed staff's accounts", d: "Deleting a user can delete their mailbox and files. Suspend or archive instead." },
            { t: "Check retention settings", d: "Some tools only keep a limited history. Note how far back each one goes." },
            { t: "Talk to us before the final shutdown", d: "A short call can tell you whether the data is worth preserving." },
          ],
        },
        {
          heading: "Selling your data alongside a closure",
          intro: "A data sale can usually run in parallel with a voluntary closure or strike-off, provided the right people approve it before the company is dissolved.",
          kind: "steps",
          items: [
            { t: "Decide to close", d: "Board and shareholders resolve to wind down." },
            { t: "Export and quote", d: "Preserve the data and get a free quote." },
            { t: "Agree terms", d: "Directors — or the liquidator — approve in writing." },
            { t: "Sold and paid", d: "Paid within 7 weeks — proceeds can help settle obligations." },
            { t: "Closure completes", d: "Your company winds down with the data sale settled." },
          ],
        },
        {
          heading: "Built around your closing timeline", kind: "checklist",
          items: [
            { t: "Fast quotes", d: "We prioritise organisations with a shutdown date and tell you quickly whether it's worth pursuing." },
            { t: "We can hold the export securely", d: "If tools must be cancelled soon, we can agree a secure, access-controlled holding arrangement in writing." },
            { t: "Clear sign-off", d: "We confirm whether directors, shareholders or a liquidator must approve — and get that in writing." },
            { t: "Your people protected", d: "Former employees' and clients' details are removed or tokenised before anything is licensed." },
          ],
        },
      ]}
      faqTitle="Questions closing companies ask"
      faqs={[
        { id: "cl-already", q: "We've already cancelled some tools. Is anything left?", a: "Possibly. Many tools keep data for a period after cancellation, and backups or local exports may exist. Tell us what you used and when you cancelled." },
        { id: "cl-liquidator", q: "We're in liquidation. Who can approve?", a: "Usually the liquidator, who acts for the company. We work directly with liquidators and provide the documentation they need." },
        { id: "cl-proceeds", q: "Where do the proceeds go?", a: "To the company, like any other asset sale or licence, to be dealt with as part of the closure under your structure and applicable law. Check with your CA or liquidator." },
      ]}
    />
  );
}
