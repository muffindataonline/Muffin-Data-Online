import { Link } from "react-router-dom";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { FaqList, FAQ_CATEGORIES } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { SITE } from "@/config/site";

const slug = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export default function Faq() {
  return (
    <>
      <PageHero
        crumb="FAQs"
        eyebrow="Frequently asked questions"
        title={<>Selling your business data: <span className="text-gold-deep">30 straight answers.</span></>}
        intro={<>If something isn't covered here, email <a href={SITE.mailto} className="font-medium text-gold-deep underline underline-offset-2">{SITE.email}</a> — a person will reply.</>}
      />

      <section className="border-t border-line bg-paper py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[240px_1fr]">
          <nav aria-label="FAQ categories" className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow mb-4">Topics</p>
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {FAQ_CATEGORIES.map((c) => (
                <li key={c.category}><a href={`#${slug(c.category)}`} className="block rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-canvas hover:text-ink">{c.category}</a></li>
              ))}
            </ul>
          </nav>
          <div className="space-y-14">
            {FAQ_CATEGORIES.map((c) => (
              <Reveal key={c.category}>
                <section id={slug(c.category)} aria-labelledby={`${slug(c.category)}-h`} className="scroll-mt-28">
                  <h2 id={`${slug(c.category)}-h`} className="mb-5 text-3xl">{c.category}</h2>
                  <FaqList items={c.items} defaultOpen={null} />
                </section>
              </Reveal>
            ))}
            <p className="text-[15px] text-muted">
              Ready to start? <Link to="/sell-your-data" className="link">Sell your data</Link>, <Link to="/get-a-data-evaluation" className="link">request a data evaluation</Link> or read <Link to="/how-it-works" className="link">how the process works</Link>.
            </p>
          </div>
        </div>
      </section>

      <FinalCta title="Still deciding? Talk to our team." cta="Contact us" to="/contact" />
    </>
  );
}
