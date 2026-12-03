import { Link } from "react-router-dom";
import { MessageSquareText, FileSignature, ServerCog, BadgeCheck, Wallet, Check } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";
import { FaqList } from "@/components/sections/FaqList";

const stages = [
  { icon: MessageSquareText, who: "You · 5 minutes", title: "Request a quote", body: "Tell us your industry, team size, years of history and the tools you've used. No data changes hands — we assess potential from what you tell us, then share an indicative quote." },
  { icon: FileSignature, who: "Together · 2–4 weeks", title: "Agree scope and terms", body: "We confirm who can approve licensing, then put scope, permitted uses, buyer approval and payment terms in writing. You can involve your own lawyer, and nothing moves until you sign." },
  { icon: ServerCog, who: "Muffin Data · agreed timeline", title: "Prepare the dataset", body: "Your administrator authorises a read-only export of the approved systems and dates. We remove or tokenise personal and client details, screen out sensitive material, test re-identification risk and package the dataset." },
  { icon: BadgeCheck, who: "Muffin Data", title: "We take it to market", body: "Once you've sold the dataset to us, we turn it into data points and train our partner AI brains." },
  { icon: Wallet, who: "Within 7 weeks", title: "Get paid", body: "Sell it to us and get money for your old stack. Payment is made within 7 weeks — or the proposal is declined." },
];

const signOff = [
  "Which systems, mailboxes, folders and dates are included",
  "What the data may be used for — and what it may not",
  "How many data points it contains",
  "How and when you're paid",
];

const askAnyBuyer = [
  "Who will actually receive our data, and can we approve them?",
  "How quickly will we be paid, and what happens if payment isn't made?",
  "How are personal and client details removed — and is re-identification tested?",
  "When are raw copies deleted, and will you confirm it in writing?",
];

const faqs = [
  { id: "hl-time", q: "How long does it take from quote to payment?", a: "Payment is made within 7 weeks. If we can't pay within 7 weeks, the proposal is declined. Your schedule is written into the agreement." },
  { id: "hl-names", q: "Will anyone know our organisation's name?", a: "Only if you agree. By default we describe datasets by industry, size and time span, and keep your name confidential." },
];

export default function HowLicensingWorks() {
  return (
    <>
      <PageHero crumb="How licensing works" parent={["Data licensing", "/how-licensing-works"]} eyebrow="How licensing works"
        title={<>Sell it to us and get money for your old stack — <span className="text-gold-deep">with your sign-off on the deal.</span></>}
        intro="We handle the export, preparation and paperwork. You agree what's included and the price, and you're paid within 7 weeks.">
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button to="/get-a-quote" arrow>Get a quote</Button>
          <Button to="/calculator" variant="light">Try the calculator</Button>
        </div>
      </PageHero>

      <section className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Start to finish" title="Five steps, start to finish." />
          <ol className="mt-12 grid gap-4 lg:grid-cols-5">
            {stages.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.05} className="h-full">
                <li className="flex h-full flex-col rounded-[6px] border border-line bg-paper p-6">
                  <div className="flex items-center justify-between"><s.icon className="h-6 w-6 text-gold-deep" aria-hidden /><span className="font-mono text-sm text-muted">0{i + 1}</span></div>
                  <p className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-gold-deep">{s.who}</p>
                  <h3 className="mt-2 text-[1.3rem] leading-tight">{s.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-paper py-20 sm:py-24">
        <div className="container-x">
          <Reveal>
            <div className="mx-auto max-w-2xl rounded-[6px] border border-line bg-canvas p-8 text-center sm:p-12">
              <h2 className="text-3xl">Nothing moves without your sign-off</h2>
              <p className="mt-3 text-[15px] text-muted">Before any export, you approve in writing:</p>
              <ul className="mx-auto mt-6 inline-block space-y-3 text-left">{signOff.map((t) => <li key={t} className="flex gap-3 text-[15px]"><Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />{t}</li>)}</ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="How you earn" title="Sell it to us and get money for your old stack." />
            <div className="mt-8 space-y-4 text-[15.5px] leading-7 text-ink/80">
              <p>Your quote sets out the price we'll pay for your data. Payment is made within 7 weeks — or the proposal is declined.</p>
              <p>It's a one-time sale: you're paid once, in full, for the dataset you sell to us.</p>
              <p>There's no cost to get a valuation or quote. How Muffin Data is paid is set out transparently in your agreement before you sign.</p>
            </div>
          </div>
          <Reveal delay={0.08}>
            <div className="rounded-[6px] border border-line bg-paper p-8">
              <h2 className="text-2xl">Questions to ask any data buyer</h2>
              <p className="mt-2 text-sm text-muted">Comparing offers? Ask these — of us, and of anyone else.</p>
              <ol className="mt-6 space-y-4">{askAnyBuyer.map((q, i) => <li key={q} className="grid grid-cols-[28px_1fr] gap-2 text-[15px]"><span className="font-mono text-gold-deep">0{i + 1}</span>{q}</li>)}</ol>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-paper py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div><h2 className="text-3xl">Questions about the process</h2><Link to="/faq" className="mt-4 inline-block text-sm font-semibold text-gold-deep hover:underline">All FAQs →</Link></div>
          <FaqList items={faqs} defaultOpen={null} />
        </div>
      </section>

      <FinalCta title="Your records are already an asset. Start earning from them." cta="Get a quote" to="/get-a-quote" />
    </>
  );
}
