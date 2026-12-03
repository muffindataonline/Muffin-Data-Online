import { TrustDoc } from "./TrustDoc";
import { FaqList } from "@/components/sections/FaqList";
import { Check } from "lucide-react";

const faqs = [
  { id: "dr-own", q: "Does our company own the emails and files our team created?", a: "Generally, records created by employees in the course of their work, on company systems, belong to the company — but employment contracts, client agreements and confidentiality obligations can limit how they're used. That's why we review them before scope is agreed." },
  { id: "dr-dpdp", q: "Which data protection law applies to us?", a: "Usually the law of the country where you're based, and sometimes the laws of the countries your clients are in — for example the GDPR in Europe, the UK GDPR, the CCPA in California or India's DPDP Act. Most of these laws share the same core ideas: be transparent, have a lawful basis, and protect the people in the data. Selling a properly de-identified dataset keeps personal data out of what buyers receive, and we work through the rest with you." },
  { id: "dr-clients", q: "Do we need our clients' consent?", a: "It depends on your client terms, your privacy notice and the nature of the data. In many cases, removing client identifiers and excluding sensitive matters is enough; in others, notice or consent may be needed, or the data may be unsuitable. We'll tell you which applies." },
  { id: "dr-prof", q: "We're a law firm / CA practice. Are there extra rules?", a: "Yes. Professional confidentiality and privilege obligations apply on top of general law. Many matters may need to be excluded, and we recommend taking advice from your professional body or counsel." },
];

const checklist = [
  "Who can approve the sale — directors, partners, a liquidator or an acquirer?",
  "Do client contracts, NDAs or engagement letters restrict use of records?",
  "What did your privacy notice tell employees and clients?",
  "Do employment contracts say anything about company records?",
  "Do your software providers' terms allow the export method?",
  "Are any records subject to professional confidentiality or sector rules?",
  "Is any data about children, health or finances — and can it be excluded?",
];

export default function DataRightsIndia() {
  return (
    <TrustDoc crumb="Data rights" current="/data-rights-india"
      title={<>Who can sell your data — <span className="text-gold-deep">and what to check first.</span></>}
      intro="A plain-language guide for organisations in any country. It isn't legal advice, but it covers the questions we work through on every first call."
      note="Information on this page is general, and data protection laws differ from country to country. Take independent legal advice for your specific situation.">
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">What organisations ask first</h2>
        <div className="mt-6"><FaqList items={faqs} defaultOpen={0} /></div>
      </article>
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">A rights checklist</h2>
        <ul className="mt-6 space-y-3">{checklist.map((c) => <li key={c} className="flex gap-3 text-[15px]"><Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />{c}</li>)}</ul>
        <p className="mt-6 rounded-[4px] bg-canvas p-4 text-[14.5px] text-ink/80">Not sure about any of these? That's normal. We go through them with you on the first call, before anything else.</p>
      </article>
    </TrustDoc>
  );
}
