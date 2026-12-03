import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2, Check } from "lucide-react";
import { quoteSchema, INDUSTRY_OPTIONS, TEAM_SIZES, YEARS_OF_HISTORY, COMPANY_STAGES } from "@shared/schemas";
import { WORK_AREAS } from "@shared/tools";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot } from "@/components/forms/Fields";
import { SuccessPanel, ErrorBanner } from "@/components/forms/FormStatus";
import { Button } from "@/components/ui/Button";
import { LICENSING_STEPS } from "@/content/licensing";
import { postJSON } from "@/lib/api";
import { SITE } from "@/config/site";

const STEP1 = ["teamSize", "yearsOfHistory", "stage", "industry", "tools"];

// ── Prefill helpers (from the calculator, tools picker or stage pages) ──
const stageParam = { operating: "Operating", "acquired-dormant": "Acquired or dormant", closing: "Closing or closed" };
function teamFromHeadcount(n) {
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n <= 10 ? "1–10" : n <= 50 ? "11–50" : n <= 200 ? "51–200" : n <= 1000 ? "201–1,000" : "More than 1,000";
}
function yearsFrom(n) {
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n < 1 ? "Less than 1 year" : n <= 2 ? "1–2 years" : n <= 5 ? "3–5 years" : n <= 10 ? "6–10 years" : "More than 10 years";
}

function Pills({ legend, options, value, onChange, error }) {
  return (
    <fieldset>
      <legend className="field-label">{legend} <span className="text-gold-deep" aria-hidden>*</span></legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
            className={`rounded-full border px-4 py-2 text-[14px] transition ${value === o ? "border-ink bg-ink font-medium text-white" : "border-line bg-paper text-ink/80 hover:border-ink/40"}`}>{o}</button>
        ))}
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </fieldset>
  );
}

export default function GetAQuote() {
  const [params] = useSearchParams();
  const [step, setStep] = useState(1);
  const [serverError, setServerError] = useState(null);
  const [done, setDone] = useState(null);
  const [estimate, setEstimate] = useState(null);

  const { register, handleSubmit, control, trigger, setError, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(quoteSchema),
    mode: "onTouched",
    defaultValues: { tools: [], country: "India", companyFax: "", estimate: "" },
  });

  // Prefill after mount (keeps prerendered HTML and first client render identical).
  useEffect(() => {
    const desk = Number(params.get("desk") ?? NaN), nonDesk = Number(params.get("nondesk") ?? 0);
    const ind = params.get("industry") ?? "";
    const est = params.get("estimate");
    setEstimate(est);
    reset((v) => ({
      ...v,
      tools: (params.get("tools") ?? "").split(",").filter((t) => WORK_AREAS.some((a) => a.tools.some(([id]) => id === t))),
      stage: stageParam[params.get("stage") ?? ""] ?? v.stage,
      teamSize: teamFromHeadcount(desk + (Number.isFinite(nonDesk) ? nonDesk : 0)) ?? v.teamSize,
      yearsOfHistory: yearsFrom(Number(params.get("years") ?? NaN)) ?? v.yearsOfHistory,
      industry: INDUSTRY_OPTIONS.includes(ind) ? ind : v.industry,
      estimate: est ?? "",
    }));
  }, [params, reset]);

  const next = async () => { if (await trigger(STEP1)) { setStep(2); document.getElementById("quote-form")?.scrollIntoView({ behavior: "smooth", block: "start" }); } };

  const onSubmit = async (data) => {
    setServerError(null);
    const res = await postJSON("/api/quotes", data);
    if (res.ok) { setDone(res.id); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else {
      if (res.fields) {
        Object.entries(res.fields).forEach(([k, m]) => setError(k, { message: m }));
        if (Object.keys(res.fields).some((k) => STEP1.includes(k))) setStep(1);
      }
      setServerError(res.error);
    }
  };

  return (
    <section className="relative overflow-hidden bg-night pb-20 pt-12 text-white sm:pt-16">
      <div aria-hidden className="absolute inset-0 opacity-50 [background:radial-gradient(600px_320px_at_85%_20%,rgb(201_162_74/0.14),transparent)]" />
      <div className="container-x relative grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <p className="eyebrow mb-5">Get a quote</p>
          <h1 className="text-[2.6rem] leading-[1.03] !text-white sm:text-[3.6rem]">Find out what your data is worth.</h1>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-white/70">Tell us your team size, years of history and the tools you've used. We'll assess licensing potential and share a quote.</p>
          <p className="mt-3 text-[15px] text-white/55">Free and confidential. No data needs to be shared.</p>
          {estimate && (
            <div className="mt-7 max-w-md rounded-[6px] border border-gold/40 bg-gold/10 p-5">
              <p className="mono-label text-gold">Your calculator estimate</p>
              <p className="mt-1 font-display text-2xl tabular-nums">{estimate}</p>
              <p className="mt-1 text-xs text-white/55">Indicative only — attached to your request.</p>
            </div>
          )}
          <h2 className="mono-label mt-12 font-sans !text-[11px] text-gold">What happens next</h2>
          <ol className="mt-5 space-y-5">
            {LICENSING_STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[36px_1fr] gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-gold/50 font-mono text-[11px] text-gold">0{i + 1}</span>
                <div><h3 className="font-sans text-[16px] font-semibold tracking-normal !text-white">{i === 0 ? "We schedule a call" : s.title}</h3><p className="mt-0.5 text-[14px] text-white/55">{i === 0 ? "A short call to understand your data and answer your questions." : s.body}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div id="quote-form" className="scroll-mt-24 text-ink">
          {done ? (
            <SuccessPanel title="Thanks — we've got your details." refId={done}>
              <p>We'll be in touch within two business days to schedule a short call. Meanwhile, see <Link className="text-gold-deep underline" to="/trust">how we protect your data</Link>.</p>
            </SuccessPanel>
          ) : (
            <form noValidate onSubmit={handleSubmit(onSubmit)} className="relative rounded-[8px] bg-champagne-soft p-6 shadow-[var(--shadow-lift)] sm:p-9" aria-label="Get a quote">
              <Honeypot {...register("companyFax")} />
              <input type="hidden" {...register("estimate")} />
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-gold-deep">Step {step} of 2</p>
                <div className="flex gap-1.5" aria-hidden>{[1, 2].map((n) => <span key={n} className={`h-1.5 w-8 rounded-full ${n <= step ? "bg-gold" : "bg-ink/15"}`} />)}</div>
              </div>

              {step === 1 ? (
                <div className="mt-4 space-y-7">
                  <h2 className="text-[1.7rem]">About your organisation</h2>
                  <Controller control={control} name="teamSize" render={({ field }) => <Pills legend="Team size" options={TEAM_SIZES} value={field.value} onChange={field.onChange} error={errors.teamSize?.message} />} />
                  <Controller control={control} name="yearsOfHistory" render={({ field }) => <Pills legend="Years of history" options={YEARS_OF_HISTORY} value={field.value} onChange={field.onChange} error={errors.yearsOfHistory?.message} />} />
                  <Controller control={control} name="stage" render={({ field }) => <Pills legend="Company stage" options={COMPANY_STAGES} value={field.value} onChange={field.onChange} error={errors.stage?.message} />} />
                  <SelectInput label="Industry" required options={INDUSTRY_OPTIONS} {...register("industry")} error={errors.industry?.message} />
                  <Controller control={control} name="tools" render={({ field }) => {
                    const val = field.value ?? [];
                    return (
                      <fieldset>
                        <legend className="field-label">Tools your team used <span className="font-normal text-muted">(optional)</span></legend>
                        <div className="space-y-3">
                          {WORK_AREAS.map((a) => (
                            <div key={a.id} className="flex flex-wrap items-center gap-2">
                              <span className="w-full text-[12px] font-medium text-ink/55 sm:w-32">{a.label}</span>
                              {a.tools.map(([id, name]) => {
                                const on = val.includes(id);
                                return <button key={id} type="button" aria-pressed={on} onClick={() => field.onChange(on ? val.filter((x) => x !== id) : [...val, id])}
                                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[13px] transition ${on ? "border-gold bg-champagne font-medium" : "border-line bg-paper text-ink/75 hover:border-ink/30"}`}>{on && <Check className="h-3 w-3" aria-hidden />}{name}</button>;
                              })}
                            </div>
                          ))}
                        </div>
                      </fieldset>
                    );
                  }} />
                  <div className="flex justify-end"><Button type="button" variant="dark" arrow onClick={next}>Continue</Button></div>
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  <h2 className="text-[1.7rem]">About you</h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextInput label="Full name" required autoComplete="name" {...register("fullName")} error={errors.fullName?.message} />
                    <TextInput label="Work email" type="email" required autoComplete="email" {...register("email")} error={errors.email?.message} />
                    <TextInput label="Company name" required autoComplete="organization" {...register("company")} error={errors.company?.message} />
                    <TextInput label="Your role" autoComplete="organization-title" placeholder="e.g. Managing partner" {...register("role")} error={errors.role?.message} />
                    <TextInput label="Phone or WhatsApp" type="tel" required autoComplete="tel" placeholder="+91 98XXX XXXXX" {...register("phone")} error={errors.phone?.message} />
                    <TextInput label="Country" required autoComplete="country-name" {...register("country")} error={errors.country?.message} />
                    <TextInput label="Website" placeholder="www.example.com" {...register("website")} error={errors.website?.message} className="sm:col-span-2" />
                  </div>
                  <TextArea label="Anything else we should know?" rows={3} {...register("message")} error={errors.message?.message} />
                  <Checkbox {...register("consent")} error={errors.consent?.message}>
                    I agree to Muffin Data contacting me about this quote, as described in the <Link to="/privacy-policy" className="text-gold-deep underline">privacy policy</Link>. <span className="text-gold-deep">*</span>
                  </Checkbox>
                  {serverError && <ErrorBanner message={serverError} />}
                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-2 px-2 py-3 text-sm font-medium text-ink/70 hover:text-ink"><ArrowLeft className="h-4 w-4" />Back</button>
                    <Button type="submit" variant="dark" disabled={isSubmitting}>{isSubmitting ? (<><Loader2 className="h-4 w-4 animate-spin" />Sending…</>) : (<>Request my quote <ArrowRight className="h-4 w-4" /></>)}</Button>
                  </div>
                </div>
              )}
              <p className="mt-6 border-t border-ink/10 pt-4 text-xs text-muted">Prefer email? Write to <a href={SITE.mailto} className="underline">{SITE.email}</a>.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
