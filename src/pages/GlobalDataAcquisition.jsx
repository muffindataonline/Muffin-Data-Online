import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CheckList } from "@/components/ui/CheckList";
import { GlobalAcquisitionVisual } from "@/components/illustrations/GlobalAcquisitionVisual";
import { FinalCta } from "@/components/sections/FinalCta";
import { REGION_NOTES } from "@/content/acquisition";
import { COUNTRIES } from "@shared/countries";

const CHECKS = ["Applicable privacy and data protection laws", "Intellectual property rules", "Export restrictions and sanctions", "Data localisation requirements", "Sector-specific regulations", "Contractual restrictions", "Cross-border transfer mechanisms", "Tax and payment considerations"];

export default function GlobalDataAcquisition() {
  const [country, setCountry] = useState("");
  const navigate = useNavigate();
  return (
    <>
      <PageHero
        crumb="Global data acquisition"
        eyebrow="Global data acquisition"
        title={<>Buying Business Data <span className="text-gold-deep">from Companies Worldwide.</span></>}
        intro="Muffin Data welcomes data acquisition enquiries from organisations across countries, regions and business markets. International submissions are welcome, subject to legal and commercial feasibility."
        aside={<div className="rounded-[10px] border border-white/10 bg-white/[0.03] p-4"><GlobalAcquisitionVisual /></div>}
      />

      <section className="section">
        <div className="container-x">
          <SectionHeading eyebrow="Regions" title="We are interested in eligible data assets from companies operating in:" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {REGION_NOTES.map((r, i) => (
              <Reveal as="li" key={r.r} delay={(i % 3) * 0.04} className="card h-full p-6">
                  <h3 className="flex items-center gap-2 text-xl"><MapPin className="h-4 w-4 text-gold-deep" aria-hidden />{r.r}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{r.n}</p>
                </Reveal>
            ))}
          </ul>
          <p className="mt-8 max-w-3xl text-sm text-muted">Legal frameworks are listed as examples of what we assess, not as legal advice or a claim of compliance. Listing a region does not mean Muffin Data has an office, representative or local purchasing operation there; enquiries are handled centrally by our team. Supplying data from the United States? See <Link to="/us-data-protection" className="link">US data protection considerations</Link>. Researching other buyers? See our <Link to="/data-buying-companies" className="link">sourced directory of data buying companies</Link> and the <Link to="/data-buying-companies-usa" className="link">US</Link> and <Link to="/data-buying-companies-india" className="link">India</Link> guides.</p>
        </div>
      </section>

      <section className="section border-y border-line bg-paper">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Cross-border assessment" title="Every international opportunity is assessed for:" />
            <Reveal className="mt-8"><CheckList items={CHECKS} cols={2} /></Reveal>
            <p className="mt-8 text-[15px] leading-relaxed text-muted">Some data cannot leave its country of origin, and some can only be transferred under specific safeguards. Where that is the case, we will tell you — and explore whether a compliant structure is possible.</p>
          </div>
          <form className="card self-start p-7 sm:p-9" onSubmit={(e) => { e.preventDefault(); navigate(`/sell-your-data?country=${encodeURIComponent(country)}#form`); }} aria-label="Start a submission from your country">
            <h2 className="text-2xl">Where is your company based?</h2>
            <p className="mt-2 text-sm text-muted">Select your country to start a submission with it pre-filled.</p>
            <label htmlFor="country-select" className="field-label mt-6">Country</label>
            <select id="country-select" value={country} onChange={(e) => setCountry(e.target.value)} className="field-input" required>
              <option value="">Select country…</option>
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <Button type="submit" arrow className="mt-6 w-full" disabled={!country}>Sell your data</Button>
          </form>
        </div>
      </section>
      <FinalCta title="Wherever your company operates, tell us about your data." />
    </>
  );
}
