import { Link } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { partnerSchema } from "@shared/schemas";
import { COUNTRIES } from "@shared/countries";
import { PARTNER_CATEGORIES, MODALITIES } from "@shared/options";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot, ChipGroup } from "./Fields";
import { SuccessPanel, ErrorBanner } from "./FormStatus";
import { Button } from "@/components/ui/Button";
import { useSubmission } from "@/hooks/useSubmission";

/** FORM C — Data partner application. */
export function PartnerForm() {
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(partnerSchema), mode: "onTouched", defaultValues: { modalities: [], companyFax: "" },
  });
  const { onSubmit, serverError, doneId } = useSubmission("partner", setError);
  const e = (k) => errors[k]?.message;
  if (doneId) return <SuccessPanel title="Application received." refId={doneId}><p>Thank you. We review partner applications individually and will be in touch if there is a fit with current sourcing needs.</p></SuccessPanel>;
  return (
    <form data-form="partner" noValidate onSubmit={handleSubmit(onSubmit)} className="card relative space-y-6 p-6 sm:p-10" aria-label="Data partner application form">
      <Honeypot {...register("companyFax")} />
      <h2 className="text-2xl sm:text-3xl">Apply to become a data partner</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Organisation" required autoComplete="organization" {...register("organisation")} error={e("organisation")} />
        <TextInput label="Contact person" required autoComplete="name" {...register("contactPerson")} error={e("contactPerson")} />
        <TextInput label="Email" type="email" required autoComplete="email" {...register("email")} error={e("email")} />
        <TextInput label="Website" autoComplete="url" {...register("website")} error={e("website")} />
        <SelectInput label="Country" required options={COUNTRIES} placeholder="Select country…" {...register("country")} error={e("country")} />
        <SelectInput label="Partner category" required options={PARTNER_CATEGORIES} {...register("partnerCategory")} error={e("partnerCategory")} />
      </div>
      <TextArea label="Sourcing capability" required rows={4} placeholder="What kinds of data can you source, collect or prepare, and from where?" {...register("sourcingCapability")} error={e("sourcingCapability")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Collection capacity" placeholder="e.g. 5,000 hours of audio per month" {...register("collectionCapacity")} error={e("collectionCapacity")} />
        <TextInput label="Languages" placeholder="e.g. Hindi, Tamil, Swahili, Arabic" {...register("languages")} error={e("languages")} />
      </div>
      <Controller name="modalities" control={control} render={({ field }) => <ChipGroup legend="Modalities" required options={MODALITIES} value={field.value} onChange={field.onChange} error={e("modalities")} />} />
      <TextArea label="Consent and rights processes" required rows={4} placeholder="How do you obtain consent, document provenance and secure the rights to supply data?" {...register("consentRightsProcesses")} error={e("consentRightsProcesses")} />
      <TextArea label="Quality assurance" rows={3} {...register("qualityAssurance")} error={e("qualityAssurance")} />
      <TextArea label="Security measures" rows={3} placeholder="Certifications you actually hold, access controls, encryption, data handling policies." {...register("securityMeasures")} error={e("securityMeasures")} />
      <TextArea label="Experience" rows={3} {...register("experience")} error={e("experience")} />
      <TextArea label="Additional information" rows={3} {...register("additional")} error={e("additional")} />
      <div className="rounded-md bg-canvas p-5">
        <Checkbox {...register("consent")} error={e("consent")}>I consent to Muffin Data using these details to review this application and contact me, as described in the <Link to="/privacy-policy" className="link" target="_blank">Privacy Policy</Link>. <span className="text-gold-deep">*</span></Checkbox>
      </div>
      {serverError && <ErrorBanner message={serverError} />}
      <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Sending…</> : "Submit application"}</Button>
    </form>
  );
}
