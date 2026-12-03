import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Search, Handshake, Hash, Users, Briefcase, Calculator, Scale, Building, Loader2 } from "lucide-react";
import { referralSchema, INDUSTRY_OPTIONS } from "@shared/schemas";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot } from "@/components/forms/Fields";
import { SuccessPanel, ErrorBanner } from "@/components/forms/FormStatus";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { postJSON } from "@/lib/api";
import { SITE } from "@/config/site";

const steps = [
  { icon: UserPlus, title: "Introduce a company", body: "Submit a few details about an organisation you know well — with their knowledge." },
  { icon: Hash, title: "Get a referral reference", body: "Every introduction receives a unique reference so it can be tracked from first contact to agreement." },
  { icon: Search, title: "We review the fit", body: "Our team contacts the organisation and assesses its data opportunity." },
  { icon: Handshake, title: "Referral terms apply", body: "If a partnership is signed, any referral fee is paid under a separate written referral agreement." },
];

const who = [
  { icon: Briefcase, label: "Business consultants & advisers" },
  { icon: Calculator, label: "Chartered accountants & finance professionals" },
  { icon: Scale, label: "Lawyers & legal consultants" },
  { icon: Users, label: "Industry associations & professional networks" },
  { icon: Building, label: "IT service providers & system integrators" },
];

export default function Referrals() {
  const [serverError, setServerError] = useState(null);
  const [done, setDone] = useState(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(referralSchema),
    mode: "onTouched",
    defaultValues: { companyCountry: "India", companyFax: "" },
  });

  const onSubmit = async (data) => {
    setServerError(null);
    const res = await postJSON("/api/referrals", data);
    if (res.ok) {
      setDone(res.id);
      document.getElementById("refer")?.scrollIntoView({ behavior: "smooth" });
    } else {
      if (res.fields) Object.entries(res.fields).forEach(([k, m]) => setError(k, { message: m }));
      setServerError(res.error);
    }
  };

  return (
    <>
      <PageHero crumb="Refer a company" eyebrow="Referral programme" title={<>Know an organisation sitting on <span className="text-gold-deep">valuable data?</span></>} intro="Consultants, advisers and professional networks are often the first to spot a good fit. Introduce an established organisation to Muffin Data, and we'll take it from there.">
        <div className="mt-9"><Button href="#refer" arrow>Refer a company</Button></div>
      </PageHero>

      <section className="border-y border-line bg-paper py-20">
        <div className="container-x">
          <h2 className="text-3xl sm:text-4xl">How referrals work</h2>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.06}>
                <li className="h-full rounded-lg border border-line bg-canvas p-6">
                  <div className="flex items-center justify-between"><s.icon className="h-6 w-6 text-gold-deep" aria-hidden /><span className="font-display text-sm text-muted">0{i + 1}</span></div>
                  <h3 className="mt-5 font-sans text-base font-semibold tracking-normal">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-3xl sm:text-4xl">Who can refer</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">Anyone with a genuine professional relationship with an organisation that may qualify. The organisation should be aware of, and happy with, the introduction.</p>
            <ul className="mt-8 space-y-3">
              {who.map((w) => (
                <li key={w.label} className="flex items-center gap-4 rounded-xl border border-line bg-paper px-5 py-4 text-[15px]"><w.icon className="h-5 w-5 text-gold-deep" aria-hidden />{w.label}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="card h-full p-7 sm:p-9">
              <h2 className="text-2xl">Commercial terms</h2>
              <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink/80">
                <li>• Referral fees, if any, are agreed in a <strong>separate written referral agreement</strong> before they apply. Submitting this form does not by itself create any entitlement to payment.</li>
                <li>• A referral is tracked by its reference number and generally credited to the first referrer to introduce an organisation that wasn't already in contact with us.</li>
                <li>• We decide independently whether to proceed with any organisation.</li>
                <li>• Referrers must not make promises about value, timing or eligibility on Muffin Data's behalf, and must disclose any referral arrangement where professional rules require it.</li>
              </ul>
              <p className="mt-6 text-sm text-muted">Interested in a formal referral partnership? Email <a className="text-gold-deep underline" href={SITE.mailto}>{SITE.email}</a>.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="refer" className="border-t border-line bg-paper py-20">
        <div className="container-x max-w-4xl">
          {done ? (
            <SuccessPanel title="Thank you for the introduction." refId={done}>
              <p>Keep this reference for your records. Our team will review the organisation and contact you if we need anything else.</p>
            </SuccessPanel>
          ) : (
            <>
              <h2 className="text-3xl sm:text-4xl">Submit a referral</h2>
              <p className="mt-3 text-muted">It takes about three minutes.</p>
              <form noValidate onSubmit={handleSubmit(onSubmit)} className="card relative mt-10 space-y-10 p-6 sm:p-10" aria-label="Referral submission">
                <Honeypot {...register("companyFax")} />
                <fieldset className="space-y-5">
                  <legend className="mb-1 font-display text-2xl">Your details</legend>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextInput label="Your name" required autoComplete="name" {...register("referrerName")} error={errors.referrerName?.message} />
                    <TextInput label="Your email" type="email" required autoComplete="email" {...register("referrerEmail")} error={errors.referrerEmail?.message} />
                    <TextInput label="Your phone" type="tel" autoComplete="tel" placeholder="+91 98XXX XXXXX" {...register("referrerPhone")} error={errors.referrerPhone?.message} />
                    <SelectInput label="You are a…" required options={["Consultant / adviser", "Accountant / CA", "Lawyer", "Employee of the company", "Industry network / association", "Other"]} {...register("referrerType")} error={errors.referrerType?.message} />
                  </div>
                </fieldset>
                <fieldset className="space-y-5">
                  <legend className="mb-1 font-display text-2xl">Company you're referring</legend>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextInput label="Company name" required {...register("companyName")} error={errors.companyName?.message} />
                    <TextInput label="Company website" placeholder="www.example.com" {...register("companyWebsite")} error={errors.companyWebsite?.message} />
                    <SelectInput label="Industry" required options={INDUSTRY_OPTIONS} {...register("companyIndustry")} error={errors.companyIndustry?.message} />
                    <SelectInput label="Approximate number of employees" required options={["1–5", "6–9", "10–29", "30–99", "100–499", "500–1,999", "2,000+"]} {...register("companySize")} error={errors.companySize?.message} />
                    <TextInput label="Country" required {...register("companyCountry")} error={errors.companyCountry?.message} />
                    <TextInput label="Contact person at the company" {...register("contactName")} error={errors.contactName?.message} />
                    <TextInput label="Contact's email" type="email" {...register("contactEmail")} error={errors.contactEmail?.message} className="sm:col-span-2" />
                  </div>
                  <TextArea label="Your relationship & why they may be a fit" {...register("relationship")} error={errors.relationship?.message} />
                </fieldset>
                <div className="space-y-4 rounded-lg bg-canvas p-5">
                  <Checkbox {...register("contactAware")} error={errors.contactAware?.message}>The company (or the contact named above) is aware that I am introducing them to Muffin Data and is happy to be contacted. <span className="text-gold-deep">*</span></Checkbox>
                  <Checkbox {...register("consent")} error={errors.consent?.message}>I consent to Muffin Data processing these details to assess this referral, as described in the <Link to="/privacy-policy" className="text-gold-deep underline">Privacy Policy</Link>, and I understand any referral fee requires a separate written agreement. <span className="text-gold-deep">*</span></Checkbox>
                </div>
                {serverError && <ErrorBanner message={serverError} />}
                <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Sending…</>) : "Submit referral"}</Button>
              </form>
            </>
          )}
        </div>
      </section>
    </>
  );
}
