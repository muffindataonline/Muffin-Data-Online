import { Link } from "react-router-dom";
import { LegalLayout } from "./LegalLayout";
import { SITE } from "@/config/site";
import { CALCULATOR_CONFIG as C } from "@/config/calculator.config";

export default function Disclaimer() {
  return (
    <LegalLayout title="Disclaimer & Data Licensing Principles" intro={`This page explains how to read the information and estimates on ${SITE.domain}, and the principles that guide every ${SITE.name} data partnership.`}>
      <h2>Valuation estimates</h2>
      <p>The data valuation calculator is an independent {SITE.name} model. It is not derived from, and does not reproduce, any other company's pricing or algorithm. It estimates an indicative range using five inputs: industry, desk employees, non-desk employees, years of operational data and where your team is based.</p>
      <ul>
        <li>Estimates are shown in Indian rupees (₹) and are capped for display between ₹10,00,000 and ₹5,00,00,000+.</li>
        <li>Headcount benchmarks (around 6+ desk employees for legal, 10+ for medical, accounting and finance, and 30+ for others) are indicative guides, not eligibility rules.</li>
        <li>Actual value depends on a review of your systems, data volume and quality, ownership and permissions, legal and regulatory constraints, and market demand. Many organisations reviewed may not receive an offer.</li>
      </ul>
      <p className="rounded-xl bg-canvas p-4">{C.disclaimer}</p>

      <h2>Data sale principles</h2>
      <h3>1. Your originals stay yours</h3>
      <p>You sell us a copy of your data under a written agreement. Your original records remain in your systems.</p>
      <h3>2. You control scope</h3>
      <p>You decide which systems, date ranges and data categories are included. Nothing is exported until scope is agreed in writing.</p>
      <h3>3. Rights first</h3>
      <p>We only work with data that the organisation owns or is otherwise entitled to sell, and where its use is consistent with client contracts, employment terms, privacy notices, professional obligations and the data protection laws that apply where the organisation is based — such as the GDPR, UK GDPR, CCPA or India's DPDP Act.</p>
      <h3>4. De-identification and screening</h3>
      <p>Direct identifiers are removed or replaced, sensitive categories are screened, and data is reviewed before licensing. De-identification reduces risk significantly, but no technique can guarantee absolute anonymity. For that reason we also impose contractual bans on re-identification and restrict permitted uses.</p>
      <h3>5. No sale of personal information</h3>
      <p>We do not sell personal information. Licensed datasets are intended for AI research, development and evaluation by vetted licensees under written terms.</p>
      <h3>6. Security</h3>
      <p>Data is transferred using encrypted, access-controlled methods and handled by a limited number of authorised personnel, with activity logged.</p>
      <h3>7. Professional and sector rules</h3>
      <p>Legal, healthcare, financial and other regulated organisations may have additional confidentiality or regulatory obligations. Some data may be unsuitable for licensing. We encourage every organisation to take independent legal advice before entering a partnership.</p>

      <h2>No advice</h2>
      <p>Content on this website is general information, not legal, tax, financial, accounting or regulatory advice. {SITE.name} does not guarantee regulatory compliance on behalf of any organisation; each organisation remains responsible for its own legal obligations.</p>

      <h2>No affiliation</h2>
      <p>References to third-party software (such as email, document, CRM or accounting tools) describe common data sources only. {SITE.name} is not affiliated with, endorsed by or an official integration partner of those companies unless expressly stated.</p>

      <p>Read our <Link to="/terms-of-use">Terms of Use</Link> and <Link to="/privacy-policy">Privacy Policy</Link>, or email <a href={SITE.mailto}>{SITE.email}</a> with any questions.</p>
    </LegalLayout>
  );
}
