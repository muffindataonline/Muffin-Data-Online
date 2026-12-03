import { TrustDoc } from "./TrustDoc";

const terms = [
  { t: "You sell us the copy", d: "You sell Muffin Data a prepared copy of your data. Once you're paid, that copy belongs to us. Your original records stay in your systems." },
  { t: "One stop for your data sale", d: "You sell your data to Muffin Data and no-one else — one stop solution to your data sales. We pay you according to the data points." },
  { t: "Scope is fixed in writing", d: "The systems, date ranges and categories included are listed in the agreement." },
  { t: "Your name stays confidential", d: "Our partner AI brains receive data points, never your company's identity, unless you agree otherwise." },
  { t: "No re-identification", d: "Our AI partners are contractually prohibited from attempting to identify any person or organisation in the data." },
  { t: "Limited partner use", d: "Our partner AI brains may use the data only for AI research, training and evaluation — not for marketing or profiling, and they can't pass it on." },
  { t: "Security obligations", d: "Our AI partners must keep the data secure and notify us promptly of any incident, so we can tell you." },
  { t: "Paid within 7 weeks", d: "We pay the agreed price within 7 weeks. If we can't, the proposal is declined." },
  { t: "Your right to sell", d: "You confirm you own the data or are entitled to sell it, and that the sale is allowed under the contracts and data protection laws that apply to you." },
  { t: "Governing law", d: "Each agreement names a governing law that works for both sides, wherever you're based." },
];

export default function LicenceTerms() {
  return (
    <TrustDoc crumb="Licence terms" current="/licence-terms"
      title={<>Ten terms, <span className="text-gold-deep">in plain words.</span></>}
      intro="These are the core terms in every data sale agreement. The binding wording is in your signed agreement, which you can review with your own lawyer."
      note="This page is a summary for information only. It isn't an offer, and it doesn't replace the signed agreement for any partnership.">
      <ol className="grid gap-3 md:grid-cols-2">
        {terms.map((x, i) => (
          <li key={x.t} className="card p-6"><span className="font-mono text-[12px] text-gold-deep">{String(i + 1).padStart(2, "0")}</span><h2 className="mt-2 font-sans text-[17px] font-semibold tracking-normal">{x.t}</h2><p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{x.d}</p></li>
        ))}
      </ol>
      <article className="card p-7 sm:p-9">
        <h2 className="text-3xl">Comparing offers from other data buyers?</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">Check how quickly you'll be paid, whether your company's name is kept confidential, whether people are de-identified before any AI is trained on the data, and whether re-identification is prohibited. If any of these is missing, ask why.</p>
      </article>
    </TrustDoc>
  );
}
