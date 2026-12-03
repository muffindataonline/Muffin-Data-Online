import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { SITE, FOOTER_NAV, CTA } from "@/config/site";
import { analyticsConfigured, openCookieSettings } from "@/lib/analytics";

export function Footer() {
  return (
    <footer id="footer-nav" className="bg-night-2 text-white">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.1fr_3fr]">
        <div>
          <Logo light className="h-7" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">Muffin Data is a global business data acquisition company. We buy eligible business data directly from companies across industries.</p>
          <a href={SITE.mailto} className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white hover:text-gold">
            <Mail className="h-4 w-4 text-gold" aria-hidden /> {SITE.email}
          </a>
          <div className="mt-7"><Button to={CTA.sell.to} arrow className="!px-4 !py-2.5">{CTA.sell.label}</Button></div>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 xl:grid-cols-6">
          {FOOTER_NAV.map((c) => (
            <nav key={c.title} aria-label={`${c.title} links`}>
              <h2 className="mono-label font-sans !text-[11px] text-white/65">{c.title}</h2>
              <ul className="mt-4 space-y-3">
                {c.links.map(([label, to]) => (
                  <li key={to}><Link to={to} className="text-sm text-white/75 transition hover:text-gold">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-xs text-white/60 sm:flex-row sm:items-start sm:justify-between">
          <p>© {SITE.copyrightYear} {SITE.name}. All rights reserved.{analyticsConfigured() && <> · <button type="button" onClick={openCookieSettings} className="underline underline-offset-2 hover:text-gold">Cookie settings</button></>}</p>
          <p className="max-w-2xl sm:text-right">Submitting an enquiry does not create a sale, purchase commitment, licence or exclusivity. Purchases are confirmed only by a written agreement signed by authorised parties. Company names mentioned on this site describe the market only and imply no partnership.</p>
        </div>
      </div>
    </footer>
  );
}
