import { Check } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";
import { FaqList } from "@/components/sections/FaqList";

/** Shared layout for the Data partnership pages (alternating cream / dark sections). */
export function PartnershipTemplate({ crumb, eyebrow, title, intro, stage, blocks, faqs, faqTitle }) {
  return (
    <>
      <PageHero crumb={crumb} parent={["Data partnership", "/operating-companies"]} eyebrow={eyebrow} title={title} intro={intro}>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button to={`/get-a-quote?stage=${stage}`} arrow>Get a quote</Button>
          <Button to="/how-licensing-works" variant="light">How licensing works</Button>
        </div>
      </PageHero>

      {blocks.map((b, bi) => {
        const dark = bi % 2 === 1;
        return (
          <section key={b.heading} className={dark ? "bg-night py-20 text-white sm:py-24" : "bg-champagne-soft py-20 sm:py-24"}>
            <div className="container-x">
              <h2 className={`max-w-3xl text-[2rem] leading-[1.08] sm:text-[2.8rem] ${dark ? "!text-white" : ""}`}>{b.heading}</h2>
              {b.intro && <p className={`mt-4 max-w-2xl text-[16.5px] leading-relaxed ${dark ? "text-white/65" : "text-ink/70"}`}>{b.intro}</p>}

              {b.kind === "grid" && (
                <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {b.items.map((it, i) => (
                    <Reveal key={it.t} delay={i * 0.04} className="h-full">
                      <article className={`h-full rounded-[6px] p-6 ${dark ? "border border-white/10 bg-white/[0.04]" : "border border-line bg-paper"}`}>
                        <span className={`font-mono text-[12px] ${dark ? "text-gold" : "text-gold-deep"}`}>0{i + 1}</span>
                        <h3 className={`mt-3 text-[1.2rem] leading-snug ${dark ? "!text-white" : ""}`}>{it.t}</h3>
                        <p className={`mt-2 text-[14.5px] leading-relaxed ${dark ? "text-white/60" : "text-muted"}`}>{it.d}</p>
                      </article>
                    </Reveal>
                  ))}
                </div>
              )}

              {b.kind === "steps" && (
                <ol className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-5 lg:gap-5">
                  {b.items.map((it, i) => (
                    <li key={it.t}>
                      <div className="flex items-center gap-3"><span className={`grid h-8 w-8 place-items-center rounded-full border font-mono text-[12px] ${dark ? "border-gold/60 text-gold" : "border-gold text-gold-deep"}`}>0{i + 1}</span>{i < b.items.length - 1 && <span aria-hidden className={`hidden h-px flex-1 lg:block ${dark ? "bg-white/15" : "bg-ink/15"}`} />}</div>
                      <h3 className={`mt-4 text-[1.15rem] ${dark ? "!text-white" : ""}`}>{it.t}</h3>
                      <p className={`mt-1.5 text-[14px] leading-relaxed ${dark ? "text-white/60" : "text-muted"}`}>{it.d}</p>
                    </li>
                  ))}
                </ol>
              )}

              {b.kind === "checklist" && (
                <ul className="mt-10 grid gap-3 md:grid-cols-2">
                  {b.items.map((it) => (
                    <li key={it.t} className={`flex gap-4 rounded-[6px] p-5 ${dark ? "border border-white/10" : "border border-line bg-paper"}`}>
                      <Check className={`mt-0.5 h-5 w-5 shrink-0 ${dark ? "text-gold" : "text-emerald-700"}`} aria-hidden />
                      <div><h3 className={`font-sans text-[15.5px] font-semibold tracking-normal ${dark ? "!text-white" : ""}`}>{it.t}</h3><p className={`mt-1 text-[14px] leading-relaxed ${dark ? "text-white/60" : "text-muted"}`}>{it.d}</p></div>
                    </li>
                  ))}
                </ul>
              )}

              {b.kind === "compare" && b.compare && (
                <div className={`mt-10 overflow-hidden rounded-[6px] ${dark ? "border border-white/10" : "border border-line bg-paper"}`}>
                  <div className={`grid grid-cols-[1fr_1fr] font-mono text-[11px] uppercase tracking-[0.12em] ${dark ? "bg-white/5" : "bg-canvas"}`}>
                    <p className={`p-4 ${dark ? "text-gold" : "text-gold-deep"}`}>{b.compare.left}</p><p className="p-4 text-muted">{b.compare.right}</p>
                  </div>
                  {b.compare.rows.map(([l, r]) => (
                    <div key={l} className={`grid grid-cols-[1fr_1fr] border-t text-[14.5px] ${dark ? "border-white/10" : "border-line"}`}>
                      <p className={`p-4 font-medium ${dark ? "text-white" : ""}`}>{l}</p><p className={`p-4 ${dark ? "text-white/55" : "text-muted"}`}>{r}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      <section className="bg-paper py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl">{faqTitle}</h2>
          <FaqList items={faqs} defaultOpen={null} />
        </div>
      </section>

      <FinalCta title="Your records are already an asset. Start earning from them." cta="Get a quote" to={`/get-a-quote?stage=${stage}`} />
    </>
  );
}
