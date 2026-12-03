import { Layers, Target, Database, History, ClipboardCheck, FileSearch, Handshake } from "lucide-react";
import { ValuationCalculator } from "@/components/calculator/ValuationCalculator";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { FinalCta } from "@/components/sections/FinalCta";
import { CALCULATOR_CONFIG as C } from "@/config/calculator.config";

const drivers = [
  { icon: Layers, title: "Connected systems", body: "Email, documents, chat and CRM that describe the same work give developers far richer context than any single source." },
  { icon: Target, title: "Records that show outcomes", body: "Data that links activity to results — a matter closed, a ticket resolved, an invoice paid — is especially useful." },
  { icon: Database, title: "More data", body: "Larger teams generate more examples. Desk-based roles usually produce the most licensable records." },
  { icon: History, title: "Longer operating history", body: "Several years of consistent records let models learn how work changes over time." },
];

const toOffer = [
  { icon: ClipboardCheck, title: "Share your details", body: "Send us your estimate and a few details about your systems." },
  { icon: FileSearch, title: "We review", body: "We look at your systems, history, data volume, ownership and permissions." },
  { icon: Handshake, title: "Receive an offer", body: "If there's a fit, we share an indicative or formal offer in writing." },
];

export default function CalculatorPage() {
  return (
    <>
      <PageHero crumb="Valuation calculator" parent={["Data licensing", "/how-licensing-works"]} eyebrow="Business data valuation" title="Estimate what your company's data could be worth." intro="Answer five quick questions to see an indicative payout range in Indian rupees." />
      <section className="-mt-8 pb-16">
        <div className="container-x relative">
          <ValuationCalculator />
        </div>
      </section>

      <section className="border-y border-line bg-paper py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="What moves your value up" title="Four things make business data more valuable." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {drivers.map((d, i) => (
              <Reveal key={d.title} delay={i * 0.05}>
                <article className="h-full rounded-lg border border-line bg-canvas p-6">
                  <d.icon className="h-6 w-6 text-gold-deep" aria-hidden />
                  <h3 className="mt-5 font-sans text-base font-semibold tracking-normal">{d.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{d.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="From an estimate to an offer" title="The calculator is a starting point." />
            <ol className="mt-10 space-y-6">
              {toOffer.map((s, i) => (
                <Reveal key={s.title} delay={i * 0.06}>
                  <li className="flex gap-5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/50 bg-champagne-soft text-gold-deep"><s.icon className="h-5 w-5" aria-hidden /></span>
                    <div><h3 className="font-sans text-base font-semibold tracking-normal">{s.title}</h3><p className="mt-1 text-[15px] text-muted">{s.body}</p></div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
          <Reveal delay={0.1}>
            <div className="card p-7 sm:p-9">
              <h2 className="text-2xl">How this estimate is calculated</h2>
              <p className="mt-4 text-[15px] leading-7 text-muted">
                The calculator is an independent Muffin Data model. It weights your desk employees fully and non-desk employees at {Math.round(C.nonDeskWeight * 100)}%, applies an industry rate per employee per year of history, gives diminishing weight to history beyond {C.fullValueYears} years, and adjusts for where your team is based. The result is shown as a range rather than a single number, between {"₹10,00,000"} and {"₹5,00,00,000+"}.
              </p>
              <p className="mt-4 rounded-xl bg-canvas p-4 text-sm leading-relaxed text-ink/80">{C.disclaimer}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <FinalCta title="Ready for a figure based on your actual data?" cta="Request an assessment" to="/get-a-quote" />
    </>
  );
}
