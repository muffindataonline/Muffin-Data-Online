import { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";

export function Field({ label, error, required, hint, children, id, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label} {required ? <span className="text-gold-deep" aria-hidden>*</span> : <span className="font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} className="field-error flex items-center gap-1" role="alert"><AlertCircle className="h-3.5 w-3.5" aria-hidden />{error}</p>}
    </div>
  );
}

export const TextInput = forwardRef(({ label, error, hint, required, className, ...rest }, ref) => {
  const id = useId();
  return (
    <Field id={id} label={label} error={error} required={required} hint={hint} className={className}>
      <input id={id} ref={ref} aria-invalid={!!error} aria-required={required} aria-describedby={error ? `${id}-err` : undefined} className="field-input" {...rest} />
    </Field>
  );
});

export const SelectInput = forwardRef(({ label, error, options, required, className, placeholder = "Select…", ...rest }, ref) => {
  const id = useId();
  return (
    <Field id={id} label={label} error={error} required={required} className={className}>
      <select id={id} ref={ref} aria-invalid={!!error} aria-required={required} className="field-input appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23737373%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10" {...rest}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  );
});

export const TextArea = forwardRef(({ label, error, required, className, ...rest }, ref) => {
  const id = useId();
  return (
    <Field id={id} label={label} error={error} required={required} className={className}>
      <textarea id={id} ref={ref} rows={5} aria-invalid={!!error} className="field-input resize-y" {...rest} />
    </Field>
  );
});

export function ChipGroup({ legend, options, value, onChange, error, required }) {
  return (
    <fieldset>
      <legend className="field-label">{legend} {required ? <span className="text-gold-deep" aria-hidden>*</span> : <span className="font-normal text-muted">(optional — select all that apply)</span>}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <label key={o} className={`cursor-pointer select-none rounded-full border px-3.5 py-2 text-[13px] transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold ${on ? "border-gold bg-champagne-soft font-semibold text-ink" : "border-line bg-paper text-ink/75 hover:border-ink/30"}`}>
              <input type="checkbox" className="sr-only" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} />
              {o}
            </label>
          );
        })}
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </fieldset>
  );
}

export const Checkbox = forwardRef(({ children, error, ...rest }, ref) => {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3 text-sm leading-relaxed text-ink/80">
        <input id={id} ref={ref} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-line accent-[#C9A24A]" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...rest} />
        <label htmlFor={id} className="cursor-pointer">{children}</label>
      </div>
      {error && <p id={`${id}-err`} className="field-error ml-8" role="alert">{error}</p>}
    </div>
  );
});

/** Hidden honeypot field — humans never see it; bots fill it. */
export const Honeypot = forwardRef((props, ref) => (
  <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
    <label>Company fax<input ref={ref} tabIndex={-1} autoComplete="off" {...props} /></label>
  </div>
));

/** Radio buttons styled as pills. Pass `registration` = register(name). */
export function RadioGroup({ legend, options, registration, error, required = true, hint }) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? `${id}-err` : undefined}>
      <legend className="field-label">{legend} {required ? <span className="text-gold-deep" aria-hidden>*</span> : <span className="font-normal text-muted">(optional)</span>}</legend>
      {hint && <p className="-mt-0.5 mb-2 text-xs text-muted">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="cursor-pointer select-none rounded-full border border-line bg-paper px-3.5 py-2 text-[13px] text-ink/80 transition hover:border-ink/30 has-[:checked]:border-gold has-[:checked]:bg-champagne-soft has-[:checked]:font-semibold has-[:checked]:text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold">
            <input type="radio" value={o} className="sr-only" {...registration} />
            {o}
          </label>
        ))}
      </div>
      {error && <p id={`${id}-err`} className="field-error" role="alert">{error}</p>}
    </fieldset>
  );
}

/** Multi-step progress indicator. */
export function Steps({ steps, current }) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Form progress">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? "step" : undefined} className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold ${i === current ? "bg-ink text-white" : i < current ? "bg-champagne-soft text-gold-deep" : "bg-canvas text-muted"}`}>
          <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${i === current ? "bg-gold text-ink" : i < current ? "bg-gold text-ink" : "bg-paper"}`}>{i + 1}</span>{s}
        </li>
      ))}
    </ol>
  );
}
