import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/** Dark inner-page header with visible breadcrumbs (BreadcrumbList schema is added at build time). */
export function PageHero({ eyebrow, title, intro, crumb, parent, aside, children }) {
  return (
    <section className="relative overflow-hidden bg-night pb-16 pt-8 text-white sm:pb-20 sm:pt-10">
      <div aria-hidden className="absolute inset-0 opacity-50 [background:radial-gradient(600px_320px_at_85%_20%,rgb(201_162_74/0.14),transparent)]" />
      <div className="container-x relative">
        <nav aria-label="Breadcrumb" className="mb-10">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/50">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            {parent && (<><li aria-hidden><ChevronRight className="h-3 w-3" /></li><li><Link to={parent[1]} className="hover:text-white">{parent[0]}</Link></li></>)}
            <li aria-hidden><ChevronRight className="h-3 w-3" /></li>
            <li aria-current="page" className="font-medium text-white/85">{crumb}</li>
          </ol>
        </nav>
        <div className={aside ? "grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:items-end" : ""}>
          <div>
            <p className="eyebrow mb-5">{eyebrow}</p>
            <h1 className="max-w-4xl text-[2.4rem] leading-[1.05] !text-white sm:text-[3.4rem] [&_.text-gold-deep]:!text-gold">{title}</h1>
            {intro && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70">{intro}</div>}
            {children}
          </div>
          {aside && <div className="text-ink">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
