import { Link } from "react-router-dom";
import { usePrefill } from "@/lib/prefill";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { evaluationSchema } from "@shared/schemas";
import { COUNTRIES } from "@shared/countries";
import { INDUSTRY_OPTIONS, DATA_CATEGORIES, DATA_FORMATS, RIGHTS_CONFIRMATION, EXISTING_LICENSING, CONTACT_METHODS } from "@shared/options";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot, RadioGroup } from "./Fields";
import { SuccessPanel, ErrorBanner } from "./FormStatus";
import { Button } from "@/components/ui/Button";
import { useSubmission } from "@/hooks/useSubmission";

/** FORM B — Get a data evaluation. */
export function EvaluationForm() {
  const prefill = usePrefill(); // link state, or ?industry= / ?country= fallback
  const pre = (list, key) => (list.includes(prefill(key)) ? prefill(key) : "");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(evaluationSchema),
    mode: "onTouched",
    defaultValues: { country: pre(COUNTRIES, "country"), industry: pre(INDUSTRY_OPTIONS, "industry"), companyFax: "" },
  });
  const { onSubmit, serverError, doneId } = useSubmission("evaluation", setError);
  const e = (k) => errors[k]?.message;

  if (doneId) {
    return (
      <SuccessPanel title="Evaluation request received." refId={doneId}>
        <p>A member of our team will review your request and contact you by your preferred method, usually within two business days. Evaluations are individual — there is no automated valuation or instant offer.</p>
      </SuccessPanel>
    );
  }
  return (
    <form data-form="evaluation" noValidate onSubmit={handleSubmit(onSubmit)} className="card relative space-y-6 p-6 sm:p-10" aria-label="Data evaluation request form">
      <Honeypot {...register("companyFax")} />
      <h2 className="text-2xl sm:text-3xl">Request a data evaluation</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Name" required autoComplete="name" {...register("fullName")} error={e("fullName")} />
        <TextInput label="Company" required autoComplete="organization" {...register("company")} error={e("company")} />
        <TextInput label="Business email" type="email" required autoComplete="email" {...register("email")} error={e("email")} />
        <TextInput label="Website" autoComplete="url" {...register("website")} error={e("website")} />
        <SelectInput label="Country" required options={COUNTRIES} placeholder="Select country…" {...register("country")} error={e("country")} />
        <SelectInput label="Industry" required options={INDUSTRY_OPTIONS} {...register("industry")} error={e("industry")} />
        <SelectInput label="Data category" required options={DATA_CATEGORIES} {...register("dataCategory")} error={e("dataCategory")} />
        <SelectInput label="Main data format" required options={DATA_FORMATS} {...register("format")} error={e("format")} />
        <TextInput label="Data volume" required placeholder="e.g. 500k rows, 120 GB" {...register("volume")} error={e("volume")} />
        <TextInput label="Data period" required placeholder="e.g. 2016 – present" {...register("period")} error={e("period")} />
      </div>
      <TextArea label="Description" required rows={5} placeholder="What the data contains, how it was generated and what you think makes it valuable." {...register("description")} error={e("description")} />
      <RadioGroup legend="Rights and ownership" options={RIGHTS_CONFIRMATION} registration={register("rightsConfirmation")} error={e("rightsConfirmation")} />
      <RadioGroup legend="Existing licensing obligations" options={EXISTING_LICENSING} registration={register("existingLicensing")} error={e("existingLicensing")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectInput label="Preferred contact method" required options={CONTACT_METHODS} {...register("preferredContact")} error={e("preferredContact")} />
        <TextInput label="Phone (with country code)" type="tel" autoComplete="tel" placeholder="+1 415 555 0100" {...register("phone")} error={e("phone")} />
      </div>
      <div className="rounded-md bg-canvas p-5">
        <Checkbox {...register("consent")} error={e("consent")}>
          I consent to Muffin Data using these details to evaluate my request and contact me, under the <Link to="/privacy-policy" className="link" target="_blank">Privacy Policy</Link> and <Link to="/data-submission-terms" className="link" target="_blank">Data Submission Terms</Link>. I understand an evaluation is not a valuation guarantee or purchase offer. <span className="text-gold-deep">*</span>
        </Checkbox>
      </div>
      {serverError && <ErrorBanner message={serverError} />}
      <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Sending…</> : "Request data evaluation"}</Button>
    </form>
  );
}
