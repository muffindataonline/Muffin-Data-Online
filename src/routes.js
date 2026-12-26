/**
 * All routes in one place. The browser lazy-loads each page (code splitting);
 * the build-time prerenderer (src/entry-server.jsx) loads them all up front.
 * The home page ("/") is rendered eagerly by App.jsx.
 */
import { INDUSTRIES } from "@/content/industries";
import { ARTICLES } from "@/content/insights";
import { GUIDES } from "@/content/guides";

const industryDetail = () => import("@/pages/IndustryDetail");
const article = () => import("@/pages/Article");
const guide = () => import("@/pages/Guide");

export const ROUTES = [
  { path: "/licensing/companies-that-buy-business-data", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/enterprise-data-licensing", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/sell-company-data-for-ai-training", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/monetize-proprietary-business-datasets", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/ai-training-data-marketplace", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/enterprise-dataset-acquisition", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/historical-business-data-licensing", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/operational-workflow-data", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/robotics-training-data", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/industrial-and-manufacturing-datasets", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/software-development-datasets", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/enterprise-communication-datasets", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/licensed-financial-and-professional-datasets", load: () => import("@/pages/LicenceTopic") },
  { path: "/licensing/multimodal-ai-training-data", load: () => import("@/pages/LicenceTopic") },
  // Sell your data
  { path: "/sell-your-data", load: () => import("@/pages/SellYourData") },
  { path: "/get-a-data-evaluation", load: () => import("@/pages/GetEvaluation") },
  { path: "/what-data-we-buy", load: () => import("@/pages/WhatDataWeBuy") },
  { path: "/how-it-works", load: () => import("@/pages/HowItWorks") },
  { path: "/data-acquisition-policy", load: () => import("@/pages/DataAcquisitionPolicy") },
  { path: "/exclusivity-agreement", load: () => import("@/pages/ExclusivityAgreement") },
  // Industries & global
  { path: "/industries", load: () => import("@/pages/Industries") },
  ...INDUSTRIES.map((i) => ({ path: `/industries/${i.slug}`, load: industryDetail })),
  { path: "/global-data-acquisition", load: () => import("@/pages/GlobalDataAcquisition") },
  // SEO guides (sell to AI companies, monetization, US safeguards, data buyers)
  ...GUIDES.map((g) => ({ path: g.path, load: guide })),
  // Partnerships
  { path: "/data-partners", load: () => import("@/pages/DataPartners") },
  { path: "/ai-developers", load: () => import("@/pages/AiDevelopers") },
  // Company & resources
  { path: "/trust-governance", load: () => import("@/pages/TrustGovernance") },
  { path: "/about", load: () => import("@/pages/About") },
  { path: "/insights", load: () => import("@/pages/Insights") },
  ...ARTICLES.map((a) => ({ path: `/insights/${a.slug}`, load: article })),
  { path: "/faq", load: () => import("@/pages/Faq") },
  { path: "/contact", load: () => import("@/pages/Contact") },
  // Legal
  { path: "/privacy-policy", load: () => import("@/pages/legal/Privacy") },
  { path: "/terms-of-use", load: () => import("@/pages/legal/Terms") },
  { path: "/data-submission-terms", load: () => import("@/pages/legal/DataSubmissionTerms") },
  { path: "/cookie-policy", load: () => import("@/pages/legal/CookiePolicy") },
];
export const loadNotFound = () => import("@/pages/NotFound");
