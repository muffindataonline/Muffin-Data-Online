import { STAGES } from "@/content/acquisition";
import { Reveal } from "@/components/ui/Reveal";

/**
 * Seven-stage acquisition flow. `compact` = numbered cards for the home page;
 * otherwise a vertical timeline with required documents per stage.
 */
export function ProcessSteps({ compact = false, dark = false }) {
  if (compact) {
    return (
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {STAGES.map((s, i) => (
          <Reveal as="li" key={s.t} delay={i * 0.04} className={`relative h-full rounded-md border p-5 ${dark ? "border-white/10 bg-white/[0.03]" : "border-line bg-paper"}`}>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold text-[13px] font-medium text-ink">{i + 1}</span>
              <h3 className={`mt-4 font-sans text-[15px] font-semibold leading-snug tracking-normal ${dark ? "!text-white" : ""}`}>{s.t}</h3>
              {i < STAGES.length - 1 && <span aria-hidden className="absolute -right-3 top-9 hidden h-px w-6 bg-gold/60 xl:block" />}
          </Reveal>
        ))}
      </ol>
    );
  }
  return (
    <ol className="relative space-y-6 before:absolute before:left-[19px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-gold/40">
      {STAGES.map((s, i) => (
        <Reveal as="li" key={s.t} className="relative grid grid-cols-[40px_1fr] gap-5">
            <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full bg-gold font-display text-[15px] font-medium text-ink">{i + 1}</span>
            <div className="card p-6 sm:p-7">
              <p className="eyebrow">Stage {i + 1}</p>
              <h3 className="mt-2 text-2xl">{s.t}</h3>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink/75">{s.d}</p>
              <div className="mt-4 flex flex-wrap gap-2">{s.docs.map((d) => <span key={d} className="chip">{d}</span>)}</div>
            </div>
          </Reveal>
      ))}
    </ol>
  );
}
