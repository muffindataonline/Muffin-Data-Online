import { Link } from "react-router-dom";
import { ScanFace, FileText, ScrollText, AppWindow, Landmark, ShieldCheck, UserCheck, EyeOff, Ban, ArrowRight, Scale, BookOpen } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Manifest } from "@/components/sections/Manifest";
import { DeidentifyDemo } from "@/components/sections/DeidentifyDemo";
import { FinalCta } from "@/components/sections/FinalCta";

const rights = [
  { icon: FileText, t: "Contracts", d: "Client agreements, NDAs and engagement letters can restrict how records are used. We review the relevant ones before proposing scope." },
  { icon: ScrollText, t: "Privacy notices", d: "What you told employees and clients about their data matters. We check your notices and help you close any gaps." },
  { icon: AppWindow, t: "Tools' terms", d: "Your software providers' terms govern exports. We only use export methods those terms allow." },
  { icon: Landmark, t: "Data protection laws, worldwide", d: "Wherever you're based, we build each deal around the data protection laws that apply to you — such as the GDPR, UK GDPR, CCPA and India's DPDP Act." },
];

const buyerControls = [
  { icon: UserCheck, t: "Every AI partner is vetted", d: "We check who they are, what they're building and how they secure data before any discussion." },
  { icon: ShieldCheck, t: "Your name stays confidential", d: "Our partner AI brains receive data points, never your company's identity." },
  { icon: EyeOff, t: "De-identified data only", d: "Our AI partners never receive raw records — only the prepared dataset described in your agreement." },
  ];

const sayNo = [
  { t: "No one can sign", d: "If we can't confirm who has authority to approve the sale, we stop." },
  { t: "A contract forbids it", d: "If client terms, NDAs or tool terms prohibit this use, that data is excluded — or the whole dataset is." },
  { t: "The data is too sensitive", d: "Health, financial and children's information, among others, is excluded when risk can't be brought down far enough." },
  { t: "People can't be removed safely", d: "If re-identification testing shows people could still be identified, we don't buy the dataset." },
  { t: "A partner fails vetting", d: "If an AI partner's purpose or security doesn't meet our standard, they don't receive data." },
];

export default function Trust() {
  return (
    <>
      <PageHero crumb="Trust" eyebrow="Trust & data protection"
        title={<>Every dataset ships with a <span className="text-gold-deep">safeguards manifest.</span></>}
        intro="Your clients and employees trusted you with their information. Before any AI developer sees a dataset, every safeguard below is checked and recorded — and if one can't be met, we don't buy it."
      />

      <section className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow mb-4">The manifest</p>
            <h2 className="text-[2rem] leading-tight sm:text-[2.6rem]">Six checks, recorded for every dataset.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink/70">You receive a copy of the completed manifest for your dataset, and buyers receive confirmation that each check was passed.</p>
          </div>
          <Reveal><Manifest /></Reveal>
        </div>
      </section>

      <section id="privacy-and-data-protection" className="scroll-mt-20 bg-night py-20 text-white sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <p className="eyebrow mb-4">Privacy & data protection</p>
            <h2 className="text-[2rem] leading-tight !text-white sm:text-[2.6rem]">People are removed before any AI is trained on your data.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-white/65">Names, contact details, account numbers and client identifiers are replaced with consistent tokens, so the work still makes sense but the people in it disappear. Sensitive categories are screened out.</p>
            <Link to="/de-identification-standard" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-gold hover:underline">Read our de-identification standard <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <Reveal delay={0.1}><DeidentifyDemo /></Reveal>
        </div>
      </section>

      <section id="legal-and-data-rights" className="scroll-mt-20 bg-champagne-soft py-20 sm:py-24">
        <div className="container-x">
          <p className="eyebrow mb-4">Legal & data rights</p>
          <h2 className="max-w-3xl text-[2rem] leading-tight sm:text-[2.6rem]">We confirm who can license before anything moves.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rights.map((r, i) => (
              <Reveal key={r.t} delay={i * 0.04} className="h-full">
                <article className="h-full rounded-[6px] border border-line bg-paper p-6"><r.icon className="h-6 w-6 text-gold-deep" aria-hidden /><h3 className="mt-4 text-[1.2rem]">{r.t}</h3><p className="mt-2 text-[14px] leading-relaxed text-muted">{r.d}</p></article>
              </Reveal>
            ))}
          </div>
          <Link to="/data-rights-india" className="mt-8 inline-flex items-center gap-1.5 font-semibold text-gold-deep hover:underline">Data rights: a plain-language guide <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </section>

      <section id="buyer-controls" className="scroll-mt-20 bg-night py-20 text-white sm:py-24">
        <div className="container-x">
          <p className="eyebrow mb-4">AI partner controls</p>
          <h2 className="max-w-3xl text-[2rem] leading-tight !text-white sm:text-[2.6rem]">Our partner AI brains earn access — every one is vetted.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {buyerControls.map((b) => (
              <article key={b.t} className="rounded-[6px] border border-white/10 bg-white/[0.04] p-6"><b.icon className="h-6 w-6 text-gold" aria-hidden /><h3 className="mt-4 text-[1.2rem] !text-white">{b.t}</h3><p className="mt-2 text-[14px] leading-relaxed text-white/60">{b.d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section id="when-we-say-no" className="scroll-mt-20 bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow mb-4">When we say no</p>
            <h2 className="text-[2rem] leading-tight sm:text-[2.6rem]">Saying no is part of the promise.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink/70">We'd rather lose a deal than license data that shouldn't be licensed. These are the situations where we stop.</p>
          </div>
          <ul className="divide-y divide-line rounded-[6px] border border-line bg-paper">
            {sayNo.map((s) => (
              <li key={s.t} className="flex gap-4 p-5"><Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden /><div><h3 className="font-sans text-[15.5px] font-semibold tracking-normal">{s.t}</h3><p className="mt-1 text-[14px] text-muted">{s.d}</p></div></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-paper py-20">
        <div className="container-x">
          <h2 className="text-[2rem] sm:text-[2.4rem]">For your lawyer or board</h2>
          <p className="mt-3 max-w-2xl text-muted">The detail behind our safeguards, written to be shared.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: ScanFace, t: "De-identification standard", d: "The five checks every dataset goes through.", to: "/de-identification-standard" },
              { icon: Scale, t: "Licence terms", d: "The core terms we propose, in plain words.", to: "/licence-terms" },
              { icon: BookOpen, t: "Data rights", d: "Who can approve a sale, and what to check.", to: "/data-rights-india" },
            ].map((c) => (
              <Link key={c.to} to={c.to} className="group rounded-[6px] border border-line bg-canvas p-6 transition hover:border-gold/60">
                <c.icon className="h-6 w-6 text-gold-deep" aria-hidden /><h3 className="mt-4 text-[1.2rem]">{c.t}</h3><p className="mt-1 text-sm text-muted">{c.d}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">Read <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden /></span>
              </Link>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-xs leading-relaxed text-muted">De-identification greatly reduces privacy risk but no method can guarantee that data can never be re-identified. This page describes our general approach and is not legal advice; the safeguards for each partnership are set out in its written agreement.</p>
        </div>
      </section>

      <FinalCta title="Questions about privacy? We'd rather you asked them." cta="Talk to our team" to="/contact" />
    </>
  );
}
