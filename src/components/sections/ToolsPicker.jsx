import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Plus, Ban, ArrowRight } from "lucide-react";
import { WORK_AREAS, NEVER_ACQUIRED, TOOL_LOGOS, linkage } from "@shared/tools";

/** Logo tile: official logo if configured in TOOL_LOGOS, otherwise a neutral monogram. */
function ToolMark({ id, name, on }) {
  const src = TOOL_LOGOS[id];
  if (src) return <img src={src} alt="" width={20} height={20} className="h-5 w-5 object-contain" loading="lazy" />;
  const initials = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-[4px] font-mono text-[10px] font-medium transition ${on ? "bg-ink text-gold" : "bg-canvas text-ink/80"}`}>{initials}</span>;
}

/** Interactive: pick the tools your team used → live "dataset profile" preview. */
export function ToolsPicker({ initial = ["slack", "gmail", "jira", "google-drive"] }) {
  const [sel, setSel] = useState(initial);
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const areas = useMemo(() => WORK_AREAS.filter((a) => a.tools.some(([id]) => sel.includes(id))), [sel]);
  const link = linkage(areas.length);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
      <div className="space-y-5">
        <p className="mono-label text-ink/75">Tools your team used</p>
        {WORK_AREAS.map((a) => (
          <fieldset key={a.id} className="grid gap-3 sm:grid-cols-[150px_1fr] sm:items-start">
            <legend className="float-left pt-2.5 text-[13px] font-medium text-ink/70 sm:float-none sm:contents">{a.label}</legend>
            <div className="flex flex-wrap gap-2">
              {a.tools.map(([id, name]) => {
                const on = sel.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)}
                    className={`inline-flex items-center gap-2 rounded-[6px] border py-1.5 pl-1.5 pr-3 text-[13.5px] transition ${on ? "border-gold bg-champagne/60 font-medium text-ink" : "border-line bg-paper text-ink/75 hover:border-ink/30"}`}>
                    <ToolMark id={id} name={name} on={on} />
                    {name}{on ? <Check className="h-3.5 w-3.5 text-gold-deep" aria-hidden /> : <Plus className="h-3.5 w-3.5 text-muted" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <div className="grid gap-3 border-t border-line pt-5 sm:grid-cols-[150px_1fr] sm:items-start">
          <p className="flex items-center gap-1.5 pt-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-red-700"><Ban className="h-3.5 w-3.5" aria-hidden />Never acquired</p>
          <ul className="flex flex-wrap gap-2">
            {NEVER_ACQUIRED.map((n) => <li key={n} className="rounded-full border border-dashed border-ink/20 px-3 py-1.5 text-[13px] text-ink/70 line-through decoration-ink/40">{n}</li>)}
          </ul>
        </div>
        <p className="text-xs text-ink/75">Product names are used only to describe common business software and imply no partnership or endorsement.</p>
      </div>

      <aside aria-live="polite" className="card p-6 lg:sticky lg:top-28">
        <p className="mono-label text-muted">Dataset profile · preview</p>
        <dl className="mt-5 grid grid-cols-2 gap-4">
          <div><dt className="text-[13px] text-muted">Connected tools</dt><dd className="mt-1 font-display text-4xl font-medium">{sel.length}</dd></div>
          <div><dt className="text-[13px] text-muted">Work areas covered</dt><dd className="mt-1 font-display text-4xl font-medium">{areas.length}<span className="text-xl text-muted">/{WORK_AREAS.length}</span></dd></div>
        </dl>
        <ul className="mt-3 flex min-h-7 flex-wrap gap-1.5">
          {areas.map((a) => <li key={a.id} className="rounded-[3px] bg-canvas px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink/70">{a.label}</li>)}
        </ul>
        <div className="mt-5 border-t border-line pt-5">
          <p className="mono-label text-muted">Cross-tool linkage</p>
          <div className="mt-2 flex items-center gap-3">
            <p className={`text-xl font-semibold ${link.level >= 3 ? "text-emerald-700" : link.level === 2 ? "text-gold-deep" : "text-ink/60"}`}>{link.label}</p>
            <div className="flex gap-1" aria-hidden>{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i <= link.level ? (link.level >= 3 ? "bg-emerald-600" : "bg-gold") : "bg-line"}`} />)}</div>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{link.note}</p>
        </div>
        <Link to="/sell-your-data#form" className="mt-6 flex items-center justify-center gap-2 rounded-[3px] bg-ink px-5 py-3.5 font-mono text-[12px] uppercase tracking-[0.12em] text-white transition hover:bg-black">
          Sell this dataset <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <p className="mt-3 text-xs leading-relaxed text-muted">An indicative profile, not a valuation. Ownership, permissions, history and quality decide what a dataset is worth — <Link to="/get-a-data-evaluation" className="underline underline-offset-2">get it evaluated</Link>.</p>
      </aside>
    </div>
  );
}
