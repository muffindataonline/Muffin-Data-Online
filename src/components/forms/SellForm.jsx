import { useState } from "react";
import { Link } from "react-router-dom";
import { usePrefill } from "@/lib/prefill";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import { sellSchema, sellStep1, sellStep2 } from "@shared/schemas";
import { COUNTRIES } from "@shared/countries";
import {
  INDUSTRY_OPTIONS, DATA_CATEGORIES, DATA_FORMATS, EMPLOYEE_BANDS, YEARS_IN_OPERATION, UPDATE_FREQUENCY,
  YES_NO_UNSURE, OWNERSHIP, AUTHORITY, PRIOR_LICENSING, EXCLUSIVITY_INTEREST, COMMERCIAL_ARRANGEMENTS,
} from "@shared/options";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot, ChipGroup, RadioGroup, Steps } from "./Fields";
import { SuccessPanel, ErrorBanner } from "./FormStatus";
import { Button } from "@/components/ui/Button";
import { useSubmission } from "@/hooks/useSubmission";

const STEP_FIELDS = [Object.keys(sellStep1.shape), Object.keys(sellStep2.shape)];
const STEP_NAMES = ["Your company", "Your data", "Rights & terms"];

/** FORM A — Sell your data. Three steps, validated per step, one submission. */
export function SellForm() {
  const prefill = usePrefill(); // link state, or ?industry= / ?country= fallback
  const [step, setStep] = useState(0);
  const pre = (list, key) => (list.includes(prefill(key)) ? prefill(key) : "");
  const { register, control, handleSubmit, trigger, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(sellSchema),
    mode: "onTouched",
    shouldUnregister: false,
    defaultValues: { country: pre(COUNTRIES, "country"), industry: pre(INDUSTRY_OPTIONS, "industry"), dataTypes: [], formats: [], companyFax: "" },
  });
  const { onSubmit, serverError, doneId } = useSubmission("sell", setError);
  const e = (k) => errors[k]?.message;

  /** If validation fails on submit (e.g. a field on an earlier step), jump to that step. */
  const onInvalid = (errs) => {
    const first = Object.keys(errs)[0];
    const idx = STEP_FIELDS.findIndex((f) => f.includes(first));
    if (idx !== -1) setStep(idx);
  };
  const next = async () => {
    if (await trigger(STEP_FIELDS[step], { shouldFocus: true })) setStep((s) => s + 1);
  };

  if (doneId) {
    return (
      <SuccessPanel title="Thank you — your data submission has been received." refId={doneId}>
        <p>Our team will review your submission and contact you, usually within two business days, about next steps. If your dataset may qualify, we will typically propose a mutual NDA before any samples are shared.</p>
        <p className="mt-3">Your submission is not a sale, licence or exclusivity agreement. Please don't send any data until we have agreed a secure process.</p>
      </SuccessPanel>
    );
  }

  return (
    <form data-form="sell" noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="card relative space-y-8 p-6 sm:p-10" aria-label="Sell your data form">
      <Honeypot {...register("companyFax")} />
      <div className="space-y-4">
        <Steps steps={STEP_NAMES} current={step} />
        <h2 className="text-2xl sm:text-3xl">{["Tell us about your company", "Tell us about your data", "Rights, restrictions & terms"][step]}</h2>
      </div>

      <div hidden={step !== 0} className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Full name" required autoComplete="name" {...register("fullName")} error={e("fullName")} />
        <TextInput label="Designation" required autoComplete="organization-title" placeholder="e.g. Director of Operations" {...register("designation")} error={e("designation")} />
        <TextInput label="Official business email" type="email" required autoComplete="email" {...register("email")} error={e("email")} hint="Please use your company email address." />
        <TextInput label="Phone number with country code" type="tel" required autoComplete="tel" placeholder="+44 20 7946 0000" {...register("phone")} error={e("phone")} />
        <TextInput label="Company name" required autoComplete="organization" {...register("company")} error={e("company")} />
        <TextInput label="Company website" autoComplete="url" placeholder="www.example.com" {...register("website")} error={e("website")} />
        <SelectInput label="Country" required options={COUNTRIES} placeholder="Select country…" {...register("country")} error={e("country")} />
        <TextInput label="State or region" autoComplete="address-level1" {...register("stateRegion")} error={e("stateRegion")} />
        <SelectInput label="Industry" required options={INDUSTRY_OPTIONS} {...register("industry")} error={e("industry")} />
        <TextInput label="Business domain" placeholder="e.g. Precision machining, B2B SaaS, freight forwarding" {...register("businessDomain")} error={e("businessDomain")} />
        <SelectInput label="Approximate number of employees" required options={EMPLOYEE_BANDS} {...register("employees")} error={e("employees")} />
        <SelectInput label="Years in operation" required options={YEARS_IN_OPERATION} {...register("yearsInOperation")} error={e("yearsInOperation")} />
      </div>

      <div hidden={step !== 1} className="space-y-6">
        <Controller name="dataTypes" control={control} render={({ field }) => (
          <ChipGroup legend="Type of data available" required options={DATA_CATEGORIES} value={field.value} onChange={field.onChange} error={e("dataTypes")} />
        )} />
        <TextArea label="Description of the data" required rows={5} placeholder="What does the dataset contain, what does each record represent, and what makes it distinctive?" {...register("description")} error={e("description")} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Approximate data volume" required placeholder="e.g. 2.4M records, 800 GB, 40,000 documents" {...register("volume")} error={e("volume")} />
          <TextInput label="Date range covered" required placeholder="e.g. 2014 – 2025" {...register("dateRange")} error={e("dateRange")} />
          <SelectInput label="Frequency of updates" required options={UPDATE_FREQUENCY} {...register("updateFrequency")} error={e("updateFrequency")} className="sm:col-span-2" />
        </div>
        <Controller name="formats" control={control} render={({ field }) => (
          <ChipGroup legend="Data format" required options={DATA_FORMATS} value={field.value} onChange={field.onChange} error={e("formats")} />
        )} />
        <TextArea label="How was the data generated or collected?" required rows={4} placeholder="e.g. Generated by our own production systems; collected from customers under our terms of service; created by our staff…" {...register("generationMethod")} error={e("generationMethod")} />
      </div>

      <div hidden={step !== 2} className="space-y-6">
        <RadioGroup legend="Is the data owned by your organisation?" options={OWNERSHIP} registration={register("ownsData")} error={e("ownsData")} />
        <RadioGroup legend="Does your organisation have authority to license or sell it?" options={AUTHORITY} registration={register("authorityToSell")} error={e("authorityToSell")} />
        <RadioGroup legend="Does the data contain personal information?" options={YES_NO_UNSURE} registration={register("personalInfo")} error={e("personalInfo")} hint="For example names, contact details, messages, IDs, health or financial details about individuals." />
        <RadioGroup legend="Does the data contain confidential or third-party information?" options={YES_NO_UNSURE} registration={register("confidentialThirdParty")} error={e("confidentialThirdParty")} />
        <RadioGroup legend="Has the data previously been licensed or sold?" options={PRIOR_LICENSING} registration={register("previouslyLicensed")} error={e("previouslyLicensed")} />
        <RadioGroup legend="Are there existing contractual restrictions?" options={YES_NO_UNSURE} registration={register("contractualRestrictions")} error={e("contractualRestrictions")} />
        <RadioGroup legend="Is the data available exclusively?" options={YES_NO_UNSURE} registration={register("availableExclusively")} error={e("availableExclusively")} />
        <RadioGroup legend="Is your company interested in a 24-month exclusive purchase arrangement?" options={EXCLUSIVITY_INTEREST} registration={register("exclusivityInterest")} error={e("exclusivityInterest")} hint={<>Exclusivity applies only to a specific dataset under a signed agreement. <Link to="/exclusivity-agreement" className="link" target="_blank">How it works</Link>.</>} />
        <SelectInput label="Preferred commercial arrangement" required options={COMMERCIAL_ARRANGEMENTS} {...register("commercialArrangement")} error={e("commercialArrangement")} />
        <TextArea label="Links to non-sensitive documentation" rows={3} placeholder="Optional: links to a schema, data dictionary or sample description approved for initial review." {...register("documentationLinks")} error={e("documentationLinks")} />
        <p className="-mt-3 text-xs text-muted">Please do <strong>not</strong> upload or link raw personal or confidential data. Descriptions, schemas and data dictionaries only.</p>
        <TextArea label="Additional comments" rows={3} {...register("comments")} error={e("comments")} />
        <div className="space-y-4 rounded-md bg-canvas p-5">
          <Checkbox {...register("consent")} error={e("consent")}>
            I consent to Muffin Data processing these details to evaluate this submission and contact me, as described in the <Link to="/privacy-policy" className="link" target="_blank">Privacy Policy</Link>. <span className="text-gold-deep">*</span>
          </Checkbox>
          <Checkbox {...register("submissionTerms")} error={e("submissionTerms")}>
            I acknowledge the <Link to="/data-submission-terms" className="link" target="_blank">Data Submission Terms</Link>: this enquiry is not a sale, purchase commitment, transfer of ownership, licence or exclusivity agreement, and I am authorised to submit it for my organisation. <span className="text-gold-deep">*</span>
          </Checkbox>
        </div>
      </div>

      {serverError && <ErrorBanner message={serverError} />}
      <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        {step > 0 ? <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden />Back</button> : <span className="text-xs text-muted">Step 1 of 3 · about 6 minutes in total</span>}
        {step < 2
          ? <Button onClick={next} arrow>Continue</Button>
          : <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Submitting…</> : "Submit data for review"}</Button>}
      </div>
    </form>
  );
}
