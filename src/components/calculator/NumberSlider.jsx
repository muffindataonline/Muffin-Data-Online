import { useEffect, useId, useState } from "react";
import { formatNumber } from "@/lib/format";

const STEPS = 1000;

export function NumberSlider({ label, hint, value, onChange, min, max, curve = false, suffix = "", maxLabel }) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => setText(String(value)), [value]);

  const toPos = (v) => (curve ? Math.round(Math.sqrt((v - min) / (max - min)) * STEPS) : v);
  const fromPos = (p) => (curve ? Math.round(min + (max - min) * Math.pow(p / STEPS, 2)) : p);
  const pos = toPos(value);
  const fill = curve ? (pos / STEPS) * 100 : ((value - min) / (max - min)) * 100;

  const commit = (raw) => {
    const n = parseInt(raw.replace(/[^\d]/g, ""), 10);
    const v = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
    onChange(v);
    setText(String(v));
  };

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <label htmlFor={`${id}-num`} className="text-sm font-medium text-ink">
          {label}
          {hint && <span className="mt-0.5 block text-xs font-normal text-muted">{hint}</span>}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id={`${id}-num`}
            inputMode="numeric"
            aria-describedby={`${id}-range-note`}
            className="w-24 rounded-[3px] border border-line bg-canvas px-3 py-1.5 text-right text-[15px] font-semibold tabular-nums focus:border-gold focus:outline-none focus:ring-4 focus:ring-champagne/50"
            value={!focused && value >= max && maxLabel ? maxLabel : text}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => { setFocused(true); setText(String(value)); requestAnimationFrame(() => e.target.select()); }}
            onBlur={(e) => { setFocused(false); commit(e.target.value); }}
            onKeyDown={(e) => { if (e.key === "Enter") commit(e.target.value); }}
          />
          {suffix && <span className="text-sm text-muted">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`${formatNumber(value)}${value >= max && maxLabel ? " or more" : ""}`}
        className="md-range w-full"
        min={curve ? 0 : min}
        max={curve ? STEPS : max}
        value={pos}
        style={{ ["--fill"]: `${fill}%` }}
        onChange={(e) => onChange(fromPos(Number(e.target.value)))}
      />
      <div id={`${id}-range-note`} className="mt-1.5 flex justify-between text-[11px] text-muted tabular-nums">
        <span>{formatNumber(min)}</span>
        <span>{maxLabel ?? formatNumber(max)}</span>
      </div>
    </div>
  );
}
