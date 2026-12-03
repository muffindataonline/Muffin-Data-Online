import { Check, X } from "lucide-react";

/** Simple icon list. `variant`: "check" (gold tick) | "cross" | "dot". `cols` for multi-column. */
export function CheckList({ items, variant = "check", cols = 1, dark = false, className = "" }) {
  const Icon = variant === "cross" ? X : Check;
  const grid = cols === 2 ? "sm:grid-cols-2" : cols === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "";
  return (
    <ul className={`grid gap-x-8 gap-y-3 ${grid} ${className}`}>
      {items.map((t) => (
        <li key={t} className={`flex gap-3 text-[15px] leading-relaxed ${dark ? "text-white/75" : "text-ink/85"}`}>
          {variant === "dot"
            ? <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            : <Icon aria-hidden className={`mt-1 h-4 w-4 shrink-0 ${variant === "cross" ? "text-red-700/70" : "text-gold-deep"}`} />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
