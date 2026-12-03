import { VALUE_FACTORS } from "@/content/acquisition";

/** "What determines the value of your company's data?" (§13) — educational, no prices. */
export function ValueFactors({ limit }) {
  const list = limit ? VALUE_FACTORS.slice(0, limit) : VALUE_FACTORS;
  return (
    <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
      {list.map(([t, d]) => (
        <div key={t} className="bg-paper p-5">
          <dt className="font-display text-[16px] font-medium">{t}</dt>
          <dd className="mt-1.5 text-[14px] leading-relaxed text-muted">{d}</dd>
        </div>
      ))}
    </dl>
  );
}
