/**
 * Single source of truth for brand, contact details and navigation.
 */
import { INDUSTRIES, FEATURED_INDUSTRIES, industryBySlug } from "@/content/industries";

export const SITE = {
  name: "Muffin Data",
  domain: "muffindata.online",
  url: "https://www.muffindata.online", // preferred canonical origin (see shared/canonical.js)
  email: "hello@muffindata.online",
  mailto: "mailto:hello@muffindata.online",
  copyrightYear: 2026,
  tagline: "Enterprise data acquisition, licensing and sourcing for AI development.",
  legalEntity: "Muffin Data", // Replace with your registered legal entity name before launch, if different.
  jurisdiction: "India", // Governing law for website terms — confirm with counsel.
  legalUpdated: "26 November 2026",
};

/** Primary CTAs used across the site. */
export const CTA = {
  sell: { label: "Sell your data", to: "/sell-your-data" },
  evaluate: { label: "Get a data evaluation", to: "/get-a-data-evaluation" },
};

/** Header navigation: dropdown groups + top-level links (covers all 13 required sections). */
export const NAV = [
  {
    label: "Sell your data",
    items: [
      { label: "Sell your data", to: "/sell-your-data", description: "Submit a data asset for a purchase review" },
      { label: "What data we buy", to: "/what-data-we-buy", description: "Data categories and business domains" },
      { label: "How it works", to: "/how-it-works", description: "From a dataset description to agreement, where applicable" },
      { label: "Our purchase policy", to: "/data-acquisition-policy", description: "Pricing factors, rights and agreements" },
      { label: "Contract-specific exclusivity", to: "/exclusivity-agreement", description: "What exclusivity covers — and what it doesn't" },
      { label: "Get a data evaluation", to: "/get-a-data-evaluation", description: "An individual review, no obligation" },
    ],
  },
  {
    label: "Industries",
    wide: true,
    items: [
      ...INDUSTRIES.filter((i) => i.slug !== "other-industries").map((i) => ({ label: i.short, to: `/industries/${i.slug}` })),
      { label: "Other industries", to: "/industries/other-industries" },
      { label: "All industries →", to: "/industries" },
    ],
  },
  { label: "Global acquisition", to: "/global-data-acquisition" },
  {
    label: "Partnerships",
    items: [
      { label: "Data partners", to: "/data-partners", description: "Collection and processing organisations" },
      { label: "AI developers", to: "/ai-developers", description: "Share your dataset requirements" },
    ],
  },
  {
    label: "Company",
    items: [
      { label: "About us", to: "/about", description: "Who we are and what we're building" },
      { label: "Trust & governance", to: "/trust-governance", description: "Provenance, rights, privacy and security" },
      { label: "Insights", to: "/insights", description: "Guides on selling and valuing data" },
      { label: "FAQs", to: "/faq", description: "30 straight answers" },
      { label: "Contact", to: "/contact", description: SITE.email },
    ],
  },
];

/** Footer columns. */
export const FOOTER_NAV = [
  { title: "Company", links: [["About us", "/about"], ["Contact", "/contact"], ["Global data acquisition", "/global-data-acquisition"]] },
  { title: "Sell your data", links: [["Sell your data", "/sell-your-data"], ["Data acquisition policy", "/data-acquisition-policy"], ["Contract-specific exclusivity", "/exclusivity-agreement"], ["What data we buy", "/what-data-we-buy"], ["How it works", "/how-it-works"], ["Get a data evaluation", "/get-a-data-evaluation"]] },
  { title: "Industries", links: [...FEATURED_INDUSTRIES.map((s) => [industryBySlug(s).short, `/industries/${s}`]), ["Other industries", "/industries/other-industries"], ["All industries", "/industries"]] },
  { title: "Partnerships", links: [["Data partners", "/data-partners"], ["AI developers", "/ai-developers"]] },
  { title: "Resources", links: [["Insights", "/insights"], ["Trust & governance", "/trust-governance"], ["FAQs", "/faq"], ["Sell data to AI companies", "/sell-data-to-ai-companies"], ["Monetize business data", "/monetize-business-data"], ["Data buying companies", "/data-buying-companies"], ["US data protection", "/us-data-protection"]] },
  { title: "Legal", links: [["Privacy policy", "/privacy-policy"], ["Terms of use", "/terms-of-use"], ["Data submission terms", "/data-submission-terms"], ["Cookie policy", "/cookie-policy"]] },
];

export const isGroup = (n) => "items" in n;
