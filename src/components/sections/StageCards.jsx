import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const STAGES = ["Operating", "Acquired", "Dormant", "Winding down", "Closed"];
const CARDS = [
  { tag: "Operating", title: "Earn from your data — without raising capital.", body: "Sell eligible historical datasets while your business keeps running. No shares given up.", to: "/sell-your-data" },
  { tag: "Acquired or dormant", title: "Archives sitting idle can still earn.", body: "After an acquisition or a pause, we work out who holds the rights to sell — case by case.", to: "/how-it-works" },
  { tag: "Closing or closed", title: "Before you delete your workspaces, check their value.", body: "Deleted data can't be sold. Talk to us before any tool is switched off.", to: "/insights/selling-data-when-closing-a-business" },
];

/** Company-stage timeline with three linked cards. */
export function StageCards() {
  return (
    <>
      <ol className="mt-10 grid grid-cols-5 items-start" aria-label="Company stages we work with">
        {STAGES.map((s, i) => (
          <li key={s} className="relative">
            <span className="relative z-10 block h-3 w-3 rounded-full border-2 border-gold bg-canvas" />
            {i < STAGES.length - 1 && <span aria-hidden className="absolute left-3 right-0 top-[5px] h-px bg-ink/25" />}
            <span className="mt-3 block font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink/70 sm:text-[11.5px]">{s}</span>
          </li>
        ))}
      </ol>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {CARDS.map((c) => (
          <Link key={c.to} to={c.to} className="group flex flex-col rounded-[6px] border border-line bg-paper p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
            <p className="mono-label text-gold-deep">{c.tag}</p>
            <h3 className="mt-4 text-[1.35rem] leading-snug">{c.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-ink">Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden /></span>
          </Link>
        ))}
      </div>
    </>
  );
}
