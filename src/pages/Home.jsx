import { Link } from "react-router-dom";
import { ArrowRight, ArrowDown, ShieldCheck, Globe2, FileSignature, Timer, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { GlobalAcquisitionVisual } from "@/components/illustrations/GlobalAcquisitionVisual";
import { HeroIllustration } from "@/components/illustrations/HeroIllustration";
import { IndustryGrid } from "@/components/sections/IndustryGrid";
import { ProtectionFlow } from "@/components/sections/ProtectionFlow";
import { ProcessSteps } from "@/components/sections/ProcessSteps";
import { Manifest } from "@/components/sections/Manifest";
import { StageCards } from "@/components/sections/StageCards";
import { AcquisitionInterest } from "@/components/sections/AcquisitionInterest";
import { FaqList } from "@/components/sections/FaqList";
import { PurchaseNotice } from "@/components/sections/PurchaseNotice";
import { DATA_TYPES, WHY_SELL, REGION_NOTES } from "@/content/acquisition";
import { CTA } from "@/config/site";

const MINI_STEPS = [
  { t: "Tell us about your data", d: "Describe the dataset — no raw data needed." },
  { t: "We evaluate it", d: "Rights, quality, uniqueness and value." },
  { t: "Agree in writing", d: "Scope, price and any exclusivity, signed." },
  { t: "Deliver & get paid", d: "Secure delivery, payment per the agreement." },
];
const H2 = "text-[2.2rem] leading-[1.05] sm:text-[3.2rem]";

export default function Home() {
  return (
    <>
      {/* 1 — HERO */}
      <section className="grid-bg relative overflow-hidden bg-night text-white">
        <div aria-hidden className="absolute inset-0 opacity-70 [background:radial-gradient(700px_380px_at_80%_30%,rgb(201_162_74/0.16),transparent)]" />
        <div className="container-x relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <p className="eyebrow mb-6 !text-gold">Muffin Data · Global business data acquisition · Worldwide</p>
            <h1 className="text-[2.7rem] leading-[1.02] !text-white sm:text-[4rem]">
              Enterprise Data Licensing for AI Training
            </h1>
            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-white/70">
              Your company generates valuable data every day — from operations and customer interactions to industrial processes and specialist workflows. Muffin Data intermediates enterprise licences and may purchase eligible datasets under a separate agreement. <span className="text-white">Describe your data without sending private records. Evaluation does not promise a purchase.</span>
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to={CTA.sell.to} arrow>Sell your data to Muffin Data</Button>
              <Button to={CTA.evaluate.to} variant="light">Get your data evaluated</Button>
            </div>
            <p className="mt-6 flex max-w-xl gap-2.5 text-[13px] leading-relaxed text-white/50">
              <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              Every opportunity is reviewed individually. Purchase decisions depend on data quality, ownership, permissions, privacy, commercial suitability and agreed contractual terms.
            </p>
          </div>
          <div className="rounded-[8px] border border-white/10 bg-white/[0.03] p-4 sm:p-6"><GlobalAcquisitionVisual /></div>
        </div>
      </section>

      {/* 1b — "YOUR DATA. OUR ACQUISITION INTEREST." — six seller segments (hover only, no links) */}
      <AcquisitionInterest />

      {/* 5 — "SELL IT TO US. GET MONEY FOR YOUR OLD STACK." (ProtectionFlow) — placed directly above the AI context section */}
      <div aria-hidden className="h-px bg-white/10" />
      <ProtectionFlow />

      {/* 2 — CONTEXT (from the live site) */}
      <section aria-labelledby="context-h" className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <Reveal>
            <h2 id="context-h" className={H2}>AI has learned from the public web. Next, it has to learn how real work gets done.</h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink/70">Developers building AI that drafts, reconciles, schedules and resolves need genuine records of how organisations operate. That knowledge isn't online. It sits inside businesses like yours.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="space-y-6 rounded-[6px] border border-line bg-paper p-6 sm:p-8" role="img" aria-label="Public web text is heavily used for AI training; private operational records are largely untapped">
              {[
                { l: "Public web text", s: "heavily used already", w: "92%", c: "bg-ink/25" },
                { l: "Private business records", s: "largely untapped", w: "18%", c: "bg-gold" },
              ].map((b) => (
                <div key={b.l}>
                  <div className="flex items-baseline justify-between gap-3"><p className="text-[15px] font-semibold">{b.l}</p><p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{b.s}</p></div>
                  <div className="mt-2 h-3 rounded-full bg-canvas"><div className={`h-3 rounded-full ${b.c}`} style={{ width: b.w }} /></div>
                </div>
              ))}
              <p className="font-mono text-[11px] text-muted">Illustrative, not to scale.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3 — OLD STACK → NEW REVENUE (animated illustration) */}
      <section id="revenue" aria-labelledby="revenue-h" className="scroll-mt-20 bg-night py-20 text-white sm:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="eyebrow mb-5 !text-gold">Business data acquisition</p>
            <h2 id="revenue-h" className="text-[2.4rem] leading-[1.03] !text-white sm:text-[3.4rem]">
              Turn years of work into a new revenue stream. <span className="!text-white/55">Sell it to us and get money for your old stack.</span>
            </h2>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-white/65">Email, documents, chat, CRM and operational systems hold years of know-how. We evaluate eligible records, de-identify them and buy them under a clear written agreement.</p>
            <ol className="mt-8 grid gap-px overflow-hidden rounded-[6px] border border-white/10 bg-white/10 sm:grid-cols-2">
              {MINI_STEPS.map((s, i) => (
                <li key={s.t} className="bg-night p-5">
                  <span className="font-mono text-[12px] text-gold">0{i + 1}</span>
                  <p className="mt-2 font-medium text-white">{s.t}</p>
                  <p className="mt-1 text-[13.5px] text-white/55">{s.d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to={CTA.sell.to} arrow>Sell your data</Button>
              <a href="#protection" className="inline-flex items-center gap-2 px-2 py-3 font-mono text-[12px] uppercase tracking-[0.12em] text-white/80 hover:text-white">See how it works <ArrowDown className="h-4 w-4" aria-hidden /></a>
            </div>
          </div>
          <Reveal delay={0.08} className="rounded-[8px] border border-white/10 bg-white/[0.03] p-4 sm:p-6"><HeroIllustration dark /></Reveal>
        </div>
      </section>

      {/* 4 — INDUSTRIES */}
      <section aria-labelledby="ind-h" className="section">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="eyebrow mb-4">Industries we evaluate</p>
              <h2 id="ind-h" className={H2}>Eligible business data from practically every industry.</h2>
            </div>
            <Button to="/industries" variant="ghost" arrow className="shrink-0">Industry directory</Button>
          </div>
          <div className="mt-12"><IndustryGrid /></div>
        </div>
      </section>


      {/* 6 — DATA TYPES */}
      <section aria-labelledby="types-h" className="section bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="eyebrow mb-4">Types of data we're interested in</p>
            <h2 id="types-h" className={H2}>From operational records to specialist datasets.</h2>
            <p className="mt-5 text-[16px] leading-relaxed text-muted">Categories we evaluate — not a list of datasets already approved for purchase.</p>
            <Link to="/what-data-we-buy" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">Data categories we review <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
          <ul className="grid border-t border-line sm:grid-cols-2">
            {DATA_TYPES.map((d, i) => (
              <li key={d.t} className="flex gap-4 border-b border-line py-4 sm:odd:pr-6 sm:even:pl-6">
                <span className="font-mono text-[12px] text-gold-deep">{String(i + 1).padStart(2, "0")}</span>
                <span><span className="block font-medium">{d.t}</span><span className="mt-0.5 block text-[13.5px] leading-relaxed text-muted">{d.d}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7 — WHY SELL */}
      <section aria-labelledby="why-h" className="section">
        <div className="container-x">
          <div className="max-w-3xl">
            <p className="eyebrow mb-4">Why sell to Muffin Data?</p>
            <h2 id="why-h" className={H2}>Review licensing options with Muffin Data.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-ink/70">Your business data may have commercial value beyond its original purpose. Instead of navigating an uncertain process alone, submit your data details to us and discuss a potential acquisition.</p>
          </div>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-[6px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
            {WHY_SELL.map((w, i) => (
              <li key={w.t} className="bg-paper p-5">
                <span className="font-mono text-[12px] text-gold-deep">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-sans text-[15px] font-semibold leading-snug tracking-normal">{w.t}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{w.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 8 — EXCLUSIVITY */}
      <section aria-labelledby="excl-h" className="grid-bg section bg-night text-white">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow mb-4 !text-gold">Negotiated terms</p>
            <h2 id="excl-h" className={`${H2} !text-white`}>Exclusivity depends on the agreement.</h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/65">Only where a 24-month restriction is expressly negotiated, the seller agrees that the specific dataset identified in the signed purchase agreement will not be sold, licensed, transferred or commercially supplied to another buyer for 24 months. </p>
            <div className="mt-8"><Button to="/exclusivity-agreement" arrow>How exclusivity works</Button><Link className="block mt-5 underline" to="/licensing/enterprise-data-licensing">Enterprise data licensing guide</Link></div>
          </div>
          <ul className="space-y-3">
            {[
              { i: FileSignature, t: "Only under a signed agreement", d: "Never triggered by an enquiry, evaluation or proposal." },
              { i: Timer, t: "Starts on an agreed date", d: "Usually tied to completion of purchase and payment conditions." },
              { i: ShieldCheck, t: "Covers the purchased dataset only", d: "Not all your company's data — and not future data unless expressly agreed." },
              { i: Globe2, t: "Reviewed for each jurisdiction", d: "Terms are drafted with legal counsel for the countries involved." },
            ].map(({ i: I, t, d }) => (
              <li key={t} className="flex gap-4 rounded-[6px] border border-white/10 bg-white/[0.03] p-5">
                <I aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <span><span className="block font-medium text-white">{t}</span><span className="mt-0.5 block text-sm text-white/60">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 9 — PROCESS */}
      <section aria-labelledby="proc-h" className="section">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="eyebrow mb-4">How the acquisition process works</p>
              <h2 id="proc-h" className={H2}>Seven stages of a potential purchase.</h2>
              <p className="mt-5 text-[16px] text-muted">Each stage may require additional documentation. No purchase is confirmed until the agreement is signed.</p>
            </div>
            <Button to="/how-it-works" variant="ghost" arrow className="shrink-0">The full process</Button>
          </div>
          <div className="mt-12"><ProcessSteps compact /></div>
        </div>
      </section>

      {/* 10 — ELIGIBILITY + MANIFEST */}
      <section id="trust" aria-labelledby="manifest-h" className="scroll-mt-20 bg-champagne-soft py-20 sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow mb-4">Our data eligibility standards</p>
            <h2 id="manifest-h" className={H2}>Every dataset ships with a safeguards manifest.</h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink/70">We consider only authorized sources. The seller must demonstrate ownership or authority, disclose restrictions, and personal or sensitive information receives additional review. If a dataset can't pass every line, we don't buy it.</p>
            <Link to="/trust-governance" className="mt-7 inline-flex items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">Trust &amp; governance <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <Reveal delay={0.1}><Manifest /></Reveal>
        </div>
      </section>

      {/* 11 — STAGES + GLOBAL */}
      <section aria-labelledby="stages-h" className="section">
        <div className="container-x">
          <p className="eyebrow mb-4">Global company submissions</p>
          <h2 id="stages-h" className={H2}>Built for organisations at every stage, in every country.</h2>
          <StageCards />
          <div className="mt-12 flex flex-col gap-4 rounded-[6px] border border-line bg-paper p-6 md:flex-row md:items-center md:justify-between">
            <ul className="flex flex-wrap gap-2">{REGION_NOTES.map((r) => <li key={r.r} className="chip">{r.r}</li>)}</ul>
            <Link to="/global-data-acquisition" className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">Global data acquisition <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      {/* 12 — FAQ */}
      <section id="questions" aria-labelledby="faq-h" className="scroll-mt-20 border-t border-line bg-paper py-20 sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="eyebrow mb-4">Frequently asked questions</p>
            <h2 id="faq-h" className={H2}>Common questions</h2>
            <Link to="/faq" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold hover:text-gold-deep">All 30 FAQs <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <div>
            <FaqList />
            <PurchaseNotice className="mt-8" />
          </div>
        </div>
      </section>

      {/* 13 — CLOSING CTA */}
      <section id="sell" aria-labelledby="close-h" className="grid-bg bg-night py-20 text-white sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow mb-5 !text-gold">Explore licensing</p>
            <h2 id="close-h" className="text-[2.4rem] leading-[1.03] !text-white sm:text-[3.6rem]">Your business has data. We want to explore buying it.</h2>
            <p className="mt-6 max-w-lg text-[17px] text-white/65">From small businesses to global enterprises. From manufacturing to finance, healthcare, technology, retail, logistics and beyond. No data needs to be shared to start.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button to={CTA.sell.to} arrow>Sell your data to Muffin Data</Button>
              <Button to={CTA.evaluate.to} variant="light">Get a data evaluation</Button>
            </div>
          </div>
          <div aria-hidden className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[6px] bg-gold/25" />
            <div className="relative rounded-[6px] bg-champagne-soft p-6 text-ink">
              <p className="mono-label text-gold-deep">Dataset · MD-0001</p>
              <p className="mt-2 font-mono text-[12.5px] text-ink/70">ops-records · 2018–2025</p>
              <p className="mt-1 font-mono text-[12.5px] text-ink/70">Email · documents · CRM · accounting</p>
              <ul className="mt-5 space-y-1.5 text-[13.5px]">
                {["Rights confirmed", "De-identified", "Purchase agreement signed"].map((t) => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-700" />{t}</li>)}
              </ul>
              <div className="mt-5 flex items-center justify-between">
                <p className="inline-block rounded-[3px] bg-ink px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-gold">Acquired</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">Illustrative</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
