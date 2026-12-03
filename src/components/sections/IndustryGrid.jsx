import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { INDUSTRIES } from "@/content/industries";
import { IndustryIcon } from "@/components/ui/IndustryIcon";

/** Grid of industry cards linking to /industries/<slug>. */
export function IndustryGrid({ slugs, showAssets = false, dark = false }) {
  const list = slugs ? slugs.map((s) => INDUSTRIES.find((i) => i.slug === s)).filter(Boolean) : INDUSTRIES;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((i) => (
        <li key={i.slug}>
          <Link to={`/industries/${i.slug}`} className={`group flex h-full flex-col rounded-md border p-5 transition ${dark ? "border-white/10 bg-white/[0.03] hover:border-gold/60" : "border-line bg-paper hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-[var(--shadow-lift)]"}`}>
            <span className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-champagne-soft text-gold-deep"><IndustryIcon name={i.icon} /></span>
              <ArrowUpRight aria-hidden className={`h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${dark ? "text-white/40" : "text-muted"}`} />
            </span>
            <span className={`mt-4 font-display text-[17px] font-medium ${dark ? "text-white" : "text-ink"}`}>{i.slug === "other-industries" ? "Other & specialist industries" : i.name}</span>
            {showAssets && <span className={`mt-2 text-[13.5px] leading-relaxed ${dark ? "text-white/60" : "text-muted"}`}>{i.assets.slice(0, 3).join(" · ")}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
