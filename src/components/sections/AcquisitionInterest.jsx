import { Store, Rocket, Building2, Globe, FlaskConical, RefreshCw } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

const SEGMENTS = [
  { icon: Store, t: "Small businesses", d: "Years of focused records from specialist, owner-led work." },
  { icon: Rocket, t: "Startups", d: "Product, support and operational data from fast-moving teams." },
  { icon: Building2, t: "Mid-sized companies", d: "Established workflows across departments and systems." },
  { icon: Globe, t: "Multinationals", d: "Large, multi-region operational and process histories." },
  { icon: FlaskConical, t: "Research institutions", d: "Research datasets collected with consent and documentation." },
  { icon: RefreshCw, t: "Closing or restructuring", d: "Consider your data's value before it is deleted." },
];

/**
 * "Your data. Our acquisition interest." — six seller segments.
 * Cards are display-only: hover lifts them, but there is no link or click action.
 */
export function AcquisitionInterest() {
  return (
    <section aria-labelledby="interest-h" className="bg-champagne-soft py-16 sm:py-20">
      <div className="container-x">
        <Reveal>
          <h2 id="interest-h" className="text-[1.75rem] leading-[1.15] sm:text-[2.1rem]">
            Your data. Our acquisition interest. <span className="!text-gold-deep">A direct business opportunity.</span>
          </h2>
        </Reveal>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SEGMENTS.map(({ icon: Icon, t, d }, i) => (
            <Reveal
              as="li"
              key={t}
              delay={i * 0.05}
              className="group flex h-full cursor-default gap-4 rounded-[6px] border border-champagne/70 bg-[#fbf8f1] p-5 sm:p-6"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-champagne/60 bg-champagne-soft text-gold-deep">
                <Icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span>
                <h3 className="font-sans text-[17px] font-medium tracking-[-0.01em]">{t}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{d}</p>
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
