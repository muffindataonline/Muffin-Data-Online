export function Segmented({ legend, options, value, onChange, cols = 3 }) {
  const grid = cols === 4 ? "grid-cols-2 sm:grid-cols-4" : cols === 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3";
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-ink">{legend}</legend>
      <div role="radiogroup" className={`grid gap-2 ${grid}`}>
        {options.map((o) => {
          const active = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={o.description}
              onClick={() => onChange(o.id)}
              className={`rounded-[3px] border px-3 py-3 text-left text-[13.5px] leading-snug transition ${active ? "border-gold bg-champagne-soft font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-gold)]" : "border-line bg-paper text-ink/80 hover:border-ink/25"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
