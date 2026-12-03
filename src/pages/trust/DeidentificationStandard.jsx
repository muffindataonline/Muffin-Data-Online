import { TrustDoc } from "./TrustDoc";
import { DeidentifyDemo } from "@/components/sections/DeidentifyDemo";

const checks = [
  { t: "Scope minimised", d: "Only the systems, folders and dates you approved are exported. Anything outside scope is never copied." },
  { t: "Direct identifiers replaced", d: "Names, email addresses, phone numbers, postal addresses, account and card numbers, PAN, Aadhaar and other government IDs are removed or replaced with consistent tokens like [PERSON_04] or [CLIENT_B]." },
  { t: "Sensitive content screened", d: "Automated detection plus trained human review flags health, financial, children's and other sensitive information, which is excluded or further transformed." },
  { t: "Re-identification tested", d: "We test whether individuals could be picked out from what remains — by combining details like job titles, locations and dates. If the risk stays too high, we generalise further or stop." },
  { t: "Independent sign-off", d: "A reviewer who didn't prepare the dataset checks the results against this standard before it's marked ready." },
];

const tokens = [
  ["Person names", "[PERSON_n] — consistent within a dataset"],
  ["Client & company names", "[CLIENT_x] / [ORG_n]"],
  ["Email & phone", "[EMAIL_n] / [PHONE_n]"],
  ["Addresses", "[ADDRESS_n] or generalised to city / state"],
  ["Government IDs, PAN, Aadhaar", "Removed entirely"],
  ["Bank & card numbers", "Removed entirely"],
  ["Exact dates", "Kept, shifted or generalised depending on risk"],
];

export default function DeidentificationStandard() {
  return (
    <TrustDoc crumb="De-identification standard" current="/de-identification-standard"
      title={<>People become tokens. <span className="text-gold-deep">The work stays.</span></>}
      intro="This is the standard every dataset must meet before it can be licensed. It's written so you can share it with your lawyer, board or clients."
      note="De-identification significantly reduces privacy risk, but no method can guarantee that data can never be re-identified. That's why we pair it with strict contractual bans on re-identification and limits on use. This standard may be updated as techniques improve.">
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">Five checks, every dataset</h2>
        <ol className="mt-6 divide-y divide-line">
          {checks.map((c, i) => (
            <li key={c.t} className="grid grid-cols-[40px_1fr] gap-3 py-5"><span className="font-mono text-gold-deep">0{i + 1}</span><div><h3 className="font-sans text-[16px] font-semibold tracking-normal">{c.t}</h3><p className="mt-1 text-[14.5px] leading-relaxed text-muted">{c.d}</p></div></li>
          ))}
        </ol>
      </article>
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">How identifiers are treated</h2>
        <div className="mt-6 overflow-hidden rounded-[4px] border border-line">
          {tokens.map(([a, b], i) => (
            <div key={a} className={`grid gap-1 p-4 text-[14.5px] sm:grid-cols-2 ${i ? "border-t border-line" : ""}`}><p className="font-medium">{a}</p><p className="font-mono text-[13px] text-ink/70">{b}</p></div>
          ))}
        </div>
      </article>
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">Checked, not just claimed</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">Toggle the example to compare an original message with its processed version. The meaning survives; the people don't.</p>
        <div className="mt-6"><DeidentifyDemo /></div>
      </article>
    </TrustDoc>
  );
}
