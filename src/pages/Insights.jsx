import { Link } from "react-router-dom";
import { ArrowRight, Clock } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { FinalCta } from "@/components/sections/FinalCta";
import { ARTICLES } from "@/content/insights";

export const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Insights() {
  return (
    <>
      <PageHero crumb="Insights" eyebrow="Insights" title={<>Guides on selling, valuing <span className="text-gold-deep">and licensing business data.</span></>}
        intro="Practical, plain-English articles for business owners and data teams considering a data sale." />
      <section className="section">
        <div className="container-x grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a, i) => (
            <Reveal key={a.slug} delay={(i % 3) * 0.04}>
              <article className="card flex h-full flex-col p-6 sm:p-7">
                <p className="eyebrow">{a.category}</p>
                <h2 className="mt-3 text-[1.35rem] leading-snug"><Link to={`/insights/${a.slug}`} className="hover:text-gold-deep">{a.title}</Link></h2>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{a.description}</p>
                <p className="mt-auto flex items-center justify-between pt-6 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden />{a.readMins} min read · {fmtDate(a.date)}</span>
                  <Link to={`/insights/${a.slug}`} className="link inline-flex items-center gap-1" aria-label={`Read: ${a.title}`}>Read <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
      <FinalCta />
    </>
  );
}
