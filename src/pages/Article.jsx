import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";
import { ARTICLES, articleBySlug } from "@/content/insights";
import { fmtDate } from "./Insights";
import NotFound from "./NotFound";

export default function Article() {
  const { pathname } = useLocation();
  const a = articleBySlug(pathname.replace(/\/+$/, "").split("/").pop());
  if (!a) return <NotFound />;
  const more = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);
  return (
    <>
      <PageHero crumb={a.title.length > 48 ? a.title.slice(0, 46).replace(/\s\S*$/, "") + "…" : a.title} parent={["Insights", "/insights"]} eyebrow={a.category} title={a.title}
        intro={<p className="text-base text-white/55">By the Muffin Data team · <time dateTime={a.date}>{fmtDate(a.date)}</time>{a.updated && a.updated !== a.date && <> · Updated <time dateTime={a.updated}>{fmtDate(a.updated)}</time></>} · {a.readMins} min read</p>} />
      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_300px]">
          <article className="prose-legal max-w-3xl [&_p]:!text-[17px] [&_p]:!leading-8">
            {a.sections.map((s, i) => (
              <div key={i}>
                {s.h && <h2>{s.h}</h2>}
                {(s.p || []).map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
                {s.list && <ul>{s.list.map((li) => <li key={li.slice(0, 24)}>{li}</li>)}</ul>}
                {s.links && <p>{s.links.map(([t, to], j) => <span key={to}>{j ? " · " : ""}<Link to={to}>{t}</Link></span>)}</p>}
              </div>
            ))}
            <p className="!mt-10 rounded-md bg-champagne-soft p-5 !text-[15px]">This article is general information, not legal or financial advice. Take independent advice before selling or licensing data.</p>
          </article>
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-6">
              <h2 className="text-xl">Thinking about selling?</h2>
              <p className="mt-2 text-sm text-muted">Tell us about your data. Every submission is reviewed individually.</p>
              <Button to="/sell-your-data" arrow className="mt-5 w-full">Sell your data</Button>
            </div>
            <nav aria-label="More insights">
              <p className="eyebrow mb-3">More insights</p>
              <ul className="space-y-3">{more.map((m) => <li key={m.slug}><Link to={`/insights/${m.slug}`} className="group flex gap-2 text-[15px] font-semibold leading-snug hover:text-gold-deep">{m.title}<ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-0 transition group-hover:opacity-100" aria-hidden /></Link></li>)}</ul>
            </nav>
          </aside>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
