import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Info, ShieldCheck } from "lucide-react";
import { CALCULATOR_CONFIG as C } from "@/config/calculator.config";
import { estimate } from "@/lib/calculator";
import { formatINR } from "@/lib/format";
import { NumberSlider } from "./NumberSlider";
import { Segmented } from "./Segmented";
import { Button } from "@/components/ui/Button";

const MAX_LABEL = "5,000+";

export function ValuationCalculator({ headingLevel = "h2", compact = false }) {
  const [industry, setIndustry] = useState("legal");
  const [desk, setDesk] = useState(25);
  const [nonDesk, setNonDesk] = useState(0);
  const [years, setYears] = useState(C.years.default);
  const [region, setRegion] = useState("india_other");
  const [copied, setCopied] = useState(false);

  const r = useMemo(() => estimate({ industry, deskEmployees: desk, nonDeskEmployees: nonDesk, years, region }), [industry, desk, nonDesk, years, region]);
  const industryLabel = C.industries.find((i) => i.id === industry).label;
  const regionLabel = C.regions.find((x) => x.id === region).label;
  const highText = `${formatINR(r.high)}${r.highCapped ? "+" : ""}`;
  const rangeText = r.empty
    ? "—"
    : r.belowFloor
      ? `Under ${formatINR(C.floor)}`
      : r.aboveCeiling
        ? `${formatINR(C.ceiling)}+`
        : `${formatINR(r.low)} – ${highText}`;

  const joinHref = `/get-a-quote?${new URLSearchParams({
    industry: industry === "legal" ? "Legal" : industry === "regulated" ? "Accounting" : "Other",
    desk: String(desk),
    nondesk: String(nonDesk),
    years: String(years),
    estimate: r.empty ? "" : rangeText,
  }).toString()}`;

  const copy = async () => {
    const text = `Muffin Data indicative estimate\nIndustry: ${industryLabel}\nDesk employees: ${desk >= C.employees.max ? MAX_LABEL : desk}\nNon-desk employees: ${nonDesk >= C.employees.max ? MAX_LABEL : nonDesk}\nYears of data: ${years}\nTeam location: ${regionLabel}\nEstimated payout range: ${rangeText}\n(Indicative only — not an offer.) https://muffindata.online/calculator`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { /* clipboard blocked */ }
  };

  const H = headingLevel;

  return (
    <div className="card mx-auto grid w-full max-w-3xl overflow-hidden">
      {/* Inputs */}
      <form className={compact ? "space-y-6 p-5 sm:p-7" : "space-y-8 p-6 sm:p-9"} onSubmit={(e) => e.preventDefault()} aria-label="Data valuation inputs">
        <Segmented legend="Your industry" options={C.industries} value={industry} onChange={setIndustry} />
        <div className={compact ? "grid gap-6 sm:grid-cols-2" : "space-y-8"}>
          <NumberSlider label="Full-time desk employees" hint={compact ? undefined : "Staff who mainly work on computers, email and documents"} value={desk} onChange={setDesk} min={C.employees.min} max={C.employees.max} curve maxLabel={MAX_LABEL} />
          <NumberSlider label="Non-desk employees" hint={compact ? undefined : "Field, clinical, site or shop-floor staff"} value={nonDesk} onChange={setNonDesk} min={C.employees.min} max={C.employees.max} curve maxLabel={MAX_LABEL} />
        </div>
        <NumberSlider label="Years of operational data" hint="How far back your digital records go" value={years} onChange={setYears} min={C.years.min} max={C.years.max} suffix="yrs" maxLabel={`${C.years.max}+`} />
        <Segmented legend="Where your team is based" options={C.regions} value={region} onChange={setRegion} cols={4} />
      </form>

      {/* Result */}
      <div className={`relative flex flex-col overflow-hidden bg-ink text-white ${compact ? "gap-5 p-5 sm:p-7" : "gap-6 p-6 sm:p-9"}`} aria-live="polite">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-3xl" />
        <div className="relative">
          <p className="mono-label text-champagne">Estimated payout range</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={rangeText} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className={`mt-3 font-display leading-tight tabular-nums ${compact ? "text-[1.8rem] sm:text-[2.1rem]" : "text-[2rem] sm:text-[2.6rem]"}`}>
              {rangeText}
            </motion.p>
          </AnimatePresence>
          <H className="sr-only">Your indicative data valuation</H>

          {!r.empty && r.belowThreshold && (
            <p className="mt-4 flex gap-2 rounded-xl bg-champagne/15 p-3 text-xs leading-relaxed text-champagne">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Organisations in this category typically have {r.minEmployees}+ desk employees. Smaller teams can still enquire — specialist datasets are reviewed case by case.
            </p>
          )}
        </div>

        <div className="relative space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button to={joinHref} arrow className="flex-1">Get a personalised assessment</Button>
            <button type="button" onClick={copy} className="inline-flex items-center justify-center gap-2 rounded-[3px] border border-white/20 px-5 py-3.5 font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-white/90 transition hover:bg-white/10">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy estimate"}
            </button>
          </div>
          <p className="flex gap-2 text-[11.5px] leading-relaxed text-white/55">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" aria-hidden />
            <span>{C.disclaimer} <Link to="/disclaimer" className="underline underline-offset-2 hover:text-white">How estimates work</Link>.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
