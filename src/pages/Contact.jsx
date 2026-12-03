import { Link } from "react-router-dom";
import { usePrefill } from "@/lib/prefill";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Clock, FileText, Search, Handshake, Loader2, ArrowRight } from "lucide-react";
import { contactSchema } from "@shared/schemas";
import { CONTACT_TOPICS } from "@shared/options";
import { COUNTRIES } from "@shared/countries";
import { TextInput, SelectInput, TextArea, Checkbox, Honeypot } from "@/components/forms/Fields";
import { SuccessPanel, ErrorBanner } from "@/components/forms/FormStatus";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { useSubmission } from "@/hooks/useSubmission";
import { SITE } from "@/config/site";

const topicFromParam = {
  sell: "Selling my company's data",
  evaluation: "Data evaluation question",
  partner: "Data partnership",
  ai: "AI developer / dataset requirement",
  privacy: "Privacy or data request",
};

const shortcuts = [
  { icon: FileText, t: "Ready to sell?", d: "The Sell Your Data form gives us everything we need to review your dataset.", to: "/sell-your-data" },
  { icon: Search, t: "Want an evaluation first?", d: "Request an individual review — no instant valuations, no obligation.", to: "/get-a-data-evaluation" },
  { icon: Handshake, t: "Partner or AI developer?", d: "Use the dedicated partner and developer forms.", to: "/data-partners" },
];

export default function Contact() {
  const prefill = usePrefill(); // link state, or ?topic= fallback
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { topic: topicFromParam[prefill("topic")] ?? "", country: "", companyFax: "" },
  });
  const { onSubmit, serverError, doneId } = useSubmission("contact", setError);
  const e = (k) => errors[k]?.message;

  return (
    <>
      <PageHero crumb="Contact" eyebrow="Contact Muffin Data" title={<>Talk to the team <span className="text-gold-deep">that buys business data.</span></>}
        intro="Questions about selling your data, an evaluation, a partnership or a dataset requirement? Send us a message. We read every one and aim to reply within two business days." />
      <section id="form" className="border-t border-line bg-paper py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <aside className="space-y-6">
            <div className="card p-7">
              <p className="mono-label text-muted">Verified business email</p>
              <a href={SITE.mailto} className="mt-2 flex items-center gap-2 text-lg font-semibold text-ink hover:text-gold-deep"><Mail className="h-5 w-5 text-gold" aria-hidden />{SITE.email}</a>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Clock className="h-4 w-4" aria-hidden /> We aim to reply within 2 business days</p>
            </div>
            <ul className="space-y-3">
              {shortcuts.map((s) => (
                <li key={s.to}>
                  <Link to={s.to} className="group flex gap-4 rounded-md border border-line bg-canvas/60 p-5 transition hover:border-gold/60">
                    <s.icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-deep" aria-hidden />
                    <span><span className="flex items-center gap-1.5 text-[15px] font-semibold">{s.t}<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span><span className="mt-0.5 block text-sm text-muted">{s.d}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
          <div>
            {doneId ? (
              <SuccessPanel title="Message received — thank you." refId={doneId}>
                <p>We'll get back to you within two business days where possible. If it's urgent, reply to our confirmation email or write to {SITE.email} quoting your reference.</p>
              </SuccessPanel>
            ) : (
              <form data-form="contact" noValidate onSubmit={handleSubmit(onSubmit)} className="card relative space-y-6 p-6 sm:p-10" aria-label="Contact form">
                <Honeypot {...register("companyFax")} />
                <h2 className="text-2xl">Send us a message</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextInput label="Your name" required autoComplete="name" {...register("fullName")} error={e("fullName")} />
                  <TextInput label="Email" type="email" required autoComplete="email" {...register("email")} error={e("email")} />
                  <TextInput label="Phone (with country code)" type="tel" autoComplete="tel" placeholder="+91 98XXX XXXXX" {...register("phone")} error={e("phone")} />
                  <TextInput label="Organisation" autoComplete="organization" {...register("organisation")} error={e("organisation")} />
                  <SelectInput label="Country" options={COUNTRIES} placeholder="Select country…" {...register("country")} error={e("country")} />
                  <SelectInput label="What's this about?" required options={CONTACT_TOPICS} {...register("topic")} error={e("topic")} />
                </div>
                <TextArea label="Message" required rows={6} {...register("message")} error={e("message")} />
                <div className="rounded-md bg-canvas p-5">
                  <Checkbox {...register("consent")} error={e("consent")}>
                    I consent to Muffin Data using these details to respond to my message, as described in the <Link to="/privacy-policy" className="link">Privacy Policy</Link>. <span className="text-gold-deep">*</span>
                  </Checkbox>
                </div>
                {serverError && <ErrorBanner message={serverError} />}
                <Button type="submit" disabled={isSubmitting} arrow={!isSubmitting}>{isSubmitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Sending…</>) : "Send message"}</Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
