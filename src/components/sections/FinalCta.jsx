import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SITE, CTA } from "@/config/site";

/** Full-width gold closing band used at the end of pages. */
export function FinalCta({
  title = "Your business has data. We want to explore buying it.",
  text = "Tell us about your company and your data. Every submission is reviewed individually by our team.",
  cta = "Sell your data to Muffin Data",
  to = CTA.sell.to,
  state,
  secondary = true,
}) {
  return (
    <section className="bg-gold">
      <Reveal className="container-x py-20 text-center sm:py-24">
        <h2 className="mx-auto max-w-4xl text-[2.2rem] leading-[1.05] sm:text-[3.2rem]">{title}</h2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] text-ink">{text}</p>
        <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button to={to} state={state} variant="dark" arrow>{cta}</Button>
          {secondary && <Button to={CTA.evaluate.to} variant="ghost">{CTA.evaluate.label}</Button>}
        </div>
        <p className="mt-6 text-sm text-ink">Or email <a href={SITE.mailto} className="font-semibold underline underline-offset-4">{SITE.email}</a></p>
      </Reveal>
    </section>
  );
}
