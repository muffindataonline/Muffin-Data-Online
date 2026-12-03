import { PartnershipTemplate } from "./PartnershipTemplate";

export default function AcquiredDormant() {
  return (
    <PartnershipTemplate
      crumb="Acquired & dormant companies" eyebrow="Acquired or dormant companies" stage="acquired-dormant"
      title={<>Archives sitting idle <span className="text-gold-deep">can still earn.</span></>}
      intro="After an acquisition, a merger or a pause in operations, years of records often sit untouched in old workspaces. If they still exist and someone can authorise their use, they may be licensable."
      blocks={[
        {
          heading: "Who can license the archives?",
          intro: "The answer depends on the paperwork. These are the situations we see most often.",
          kind: "grid",
          items: [
            { t: "Acquired with its records", d: "If the buyer took over the business and its data, the acquirer usually holds licensing rights." },
            { t: "Assets sold, entity kept", d: "If only some assets were sold, records may still belong to the original company and its directors can approve." },
            { t: "Dormant company", d: "A company that has paused trading still owns its records; its directors can normally authorise licensing." },
            { t: "Merged into a group", d: "Rights usually sit with the surviving entity, subject to what the merger documents say about data." },
            { t: "Records with founders", d: "If archives were handed to founders personally, ownership needs careful review before anything else." },
            { t: "Not sure?", d: "Send us what you have. We'll review the documents with you before discussing value." },
          ],
        },
        {
          heading: "We settle the rights question first", kind: "steps",
          items: [
            { t: "Gather documents", d: "Acquisition or merger agreements, board resolutions, tool admin details." },
            { t: "Rights review", d: "We map who owns the data and who can sign." },
            { t: "Confirm authority", d: "The right person or entity approves in writing." },
            { t: "Quote and terms", d: "Only then do we discuss value, scope and buyers." },
            { t: "Prepare and license", d: "Export, de-identification and payment as agreed." },
          ],
        },
        {
          heading: "Revenue from archives you already own", kind: "checklist",
          items: [
            { t: "No new work required", d: "The value is in records that already exist — no operations needed." },
            { t: "Keep tools alive until we talk", d: "Old workspaces are often on low-cost plans. Don't cancel them before an export." },
            { t: "Shareholders benefit", d: "Licensing income can be distributed or used to settle obligations, as your structure allows." },
            { t: "Same safeguards", d: "Every dataset passes the full safeguards manifest, whatever the company's stage." },
          ],
        },
      ]}
      faqTitle="Questions about rights and approvals"
      faqs={[
        { id: "ad-acquirer", q: "We were acquired. Do we need the acquirer's permission?", a: "Often, yes — if the acquisition included the business's records, the acquirer may now own them. We review the agreement with you and, where needed, help approach the acquirer." },
        { id: "ad-access", q: "We've lost admin access to an old tool. Is it too late?", a: "Not necessarily. Many tools let a verified owner recover admin access. We can help you work through the vendor's recovery process." },
        { id: "ad-directors", q: "Do all directors need to approve?", a: "That depends on your articles and any shareholder agreements. Typically a board resolution is enough; we'll confirm what's needed." },
      ]}
    />
  );
}
