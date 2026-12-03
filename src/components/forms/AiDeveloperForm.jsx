import { Link } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { aiDeveloperSchema } from "@shared/schemas";
import { COUNTRIES } from "@shared/countries";
import { MODALITIES, INDUSTRY_OPTIONS, AI_TIMELINES, AI_LICENSING_MODELS } from "@shared/options";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot, ChipGroup } from "./Fields";
import { SuccessPanel, ErrorBanner } from "./FormStatus";
import { Button } from "@/components/ui/Button";
import { useSubmission } from "@/hooks/useSubmission";

/** FORM D — AI developer dataset enquiry. */
export function AiDeveloperForm() {
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(aiDeveloperSchema), mode: "onTouched", defaultValues: { modalities: [], domains: [], companyFax: "" },
  });
  const { onSubmit, serverError, doneId } = useSubmission("ai-developer", setError);
  const e = (k) => errors[k]?.message;
  if (doneId) return <SuccessPanel title="Requirements received." refId={doneId}><p>Thank you. We'll review your requirements against current and potential sourcing and come back to you with an honest view of what we can and can't support.</p></SuccessPanel>;
  return (
    <form data-form="ai-developer" noValidate onSubmit={handleSubmit(onSubmit)} className="card relative space-y-6 p-6 sm:p-10" aria-label="AI developer enquiry form">
      <Honeypot {...register("companyFax")} />
      <h2 className="text-2xl sm:text-3xl">Share your dataset requirements</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Name" required autoComplete="name" {...register("fullName")} error={e("fullName")} />
        <TextInput label="Work email" type="email" required autoComplete="email" {...register("email")} error={e("email")} />
        <TextInput label="Organisation" required autoComplete="organization" {...register("organisation")} error={e("organisation")} />
        <TextInput label="Role" autoComplete="organization-title" {...register("role")} error={e("role")} />
        <TextInput label="Website" autoComplete="url" {...register("website")} error={e("website")} />
        <SelectInput label="Country" required options={COUNTRIES} placeholder="Select country…" {...register("country")} error={e("country")} />
      </div>
      <Controller name="modalities" control={control} render={({ field }) => <ChipGroup legend="Modalities needed" required options={MODALITIES} value={field.value} onChange={field.onChange} error={e("modalities")} />} />
      <Controller name="domains" control={control} render={({ field }) => <ChipGroup legend="Industries / domains of interest" options={INDUSTRY_OPTIONS} value={field.value} onChange={field.onChange} error={e("domains")} />} />
      <TextArea label="Dataset requirements" required rows={5} placeholder="Use case, data characteristics, languages, quality bar, provenance requirements…" {...register("requirements")} error={e("requirements")} />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextInput label="Approximate volume" {...register("volume")} error={e("volume")} />
        <SelectInput label="Timeline" required options={AI_TIMELINES} {...register("timeline")} error={e("timeline")} />
        <SelectInput label="Licensing model" required options={AI_LICENSING_MODELS} {...register("licensingModel")} error={e("licensingModel")} />
      </div>
      <div className="rounded-md bg-canvas p-5">
        <Checkbox {...register("consent")} error={e("consent")}>I consent to Muffin Data using these details to respond to my enquiry, as described in the <Link to="/privacy-policy" className="link" target="_blank">Privacy Policy</Link>. <span className="text-gold-deep">*</span></Checkbox>
      </div>
      {serverError && <ErrorBanner message={serverError} />}
      <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Sending…</> : "Send requirements"}</Button>
    </form>
  );
}
