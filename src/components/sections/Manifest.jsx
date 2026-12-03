import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

export const MANIFEST = [
  { title: "Rights and authority confirmed", body: "We check who can approve the sale and review contracts or notices that could restrict it.", tag: "Verified" },
  { title: "Signed purchase agreement", body: "Dataset scope, price, permitted uses and any exclusivity are signed by both parties before anything moves.", tag: "Signed" },
  { title: "Personal and client details removed", body: "Names, contact details and client identifiers are removed or replaced with consistent tokens.", tag: "Removed" },
  { title: "Re-identification risk tested", body: "We test whether individuals could be identified. If the risk stays too high, we stop.", tag: "Tested" },
  { title: "Partner use limited by contract", body: "Permitted uses are written down, onward sharing is restricted and re-identification is prohibited.", tag: "Bound" },
  { title: "Working copies deleted on schedule", body: "Raw exports are deleted on an agreed timeline once preparation is complete.", tag: "Scheduled" },
];

/** "Safeguards manifest" card. Rows tick on one by one when scrolled into view. */
export function Manifest({ id = "MD-0001", scope = "ops-records · 2018–2025" }) {
  const ref = useRef(null);
  const [n, setN] = useState(MANIFEST.length); // SSR / no-JS: all ticked
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    setN(0);
    let timer;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let i = 0;
      timer = window.setInterval(() => { i += 1; setN(i); if (i >= MANIFEST.length) window.clearInterval(timer); }, 380);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); if (timer) window.clearInterval(timer); };
  }, []);

  return (
    <div ref={ref} className="rounded-[6px] border border-line bg-paper p-6 text-ink shadow-[var(--shadow-lift)] sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-3">
        <p className="mono-label">Safeguards manifest</p>
        <p className="font-mono text-[11px] text-muted">{id} · {scope}</p>
      </div>
      <ul className="divide-y divide-line">
        {MANIFEST.map((m, i) => {
          const done = i < n;
          return (
            <li key={m.title} className="grid grid-cols-[28px_1fr_auto] gap-3 py-4">
              <span className={`mt-0.5 grid h-6 w-6 place-items-center rounded-full transition-colors duration-300 ${done ? "bg-emerald-600 text-white" : "border border-line text-transparent"}`}><Check className="h-3.5 w-3.5" aria-hidden /></span>
              <div>
                <p className="text-[15px] font-semibold">{m.title}</p>
                <p className="mt-0.5 text-[13.5px] leading-relaxed text-muted">{m.body}</p>
              </div>
              <span className={`h-fit rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-opacity duration-300 ${done ? "bg-emerald-50 text-emerald-700 opacity-100" : "opacity-0"}`}>{m.tag}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
