import { licensing } from "./licenceTopics.js";
/**
 * Per-route SEO metadata — the single source for <title>, description,
 * canonical, Open Graph, breadcrumbs, JSON-LD type and sitemap priority.
 * Read at runtime (useSeo) and at build time (scripts/prerender.mjs).
 */
import { INDUSTRIES } from "./industries.js";
import { ARTICLES } from "./insights.js";
import { GUIDES } from "./guides.js";

const SELL = ["Sell your data", "/sell-your-data"];
const INDUSTRY = ["Industries", "/industries"];
const INSIGHTS = ["Insights", "/insights"];
const LEGAL = ["Legal", "/terms-of-use"];

const STATIC = [
  ...licensing,
  { path: "/", updated: "2026-12-04", crumb: "Home", priority: "1.0", schema: "home",
    title: "Muffin Data | Enterprise Data Licensing for AI",
    description: "We mediate enterprise dataset licensing and may purchase eligible data directly under written agreements. Start with metadata only." },
  { path: "/sell-your-data", crumb: "Sell your data", priority: "1.0", schema: "service",
    title: "Sell Your Company Data | Business Data Licensing | Muffin Data",
    description: "Want to sell your company's business data? Muffin Data evaluates eligible datasets from companies in every industry and country for purchase." },
  { path: "/get-a-data-evaluation", crumb: "Get a data evaluation", priority: "0.9", parent: SELL,
    title: "Get Your Business Data Evaluated | Muffin Data",
    description: "Request an evaluation of your company's data. We review rights, quality, uniqueness and commercial fit. No instant valuations, no obligation." },
  { path: "/industries", crumb: "Industries", priority: "0.9",
    title: "Industries for Data Licensing | Muffin Data",
    description: "Manufacturing, finance, healthcare, retail, logistics, energy and 30+ more sectors: the business data Muffin Data buys, industry by industry." },
  { path: "/global-data-acquisition", updated: "2026-12-03", crumb: "Global data acquisition", priority: "0.8",
    title: "Global Data Acquisition | Buying Business Data Worldwide | Muffin Data",
    description: "Muffin Data buys business data from companies in every region: the Americas, Europe, UK, Middle East, Africa, Asia and Oceania, subject to law." },
  { path: "/what-data-we-buy", crumb: "Data categories we review", priority: "0.9", parent: SELL,
    title: "What Data We Buy | Business Data Categories | Muffin Data",
    description: "The business data Muffin Data buys: operational, industrial, financial, support, research, speech, image and multilingual data, from Slack to Jira." },
  { path: "/how-it-works", crumb: "How it works", priority: "0.9", parent: SELL,
    title: "How Selling Data to Muffin Data Works | 7-Stage Acquisition Process",
    description: "From submission to secure delivery and payment: the seven stages of Muffin Data's business data acquisition process, and what each stage requires." },
  { path: "/data-acquisition-policy", crumb: "Our purchase policy", priority: "0.9", parent: SELL,
    title: "Data Acquisition Policy | We Buy Eligible Business Data | Muffin Data",
    description: "How Muffin Data buys business data from its owners: evaluation, pricing factors, rights, written agreements, 24-month exclusivity and payment." },
  { path: "/exclusivity-agreement", crumb: "24-month exclusivity", priority: "0.8", parent: SELL,
    title: "24-Month Exclusive Data Acquisition Agreement | Muffin Data",
    description: "What Muffin Data's 24-month exclusive acquisition agreement covers, when it starts, what it doesn't restrict and the terms every agreement defines." },
  { path: "/data-partners", updated: "2026-12-03", crumb: "Data partners", priority: "0.7",
    title: "Data Partners | Collection & Processing Partnerships | Muffin Data",
    description: "Data collection, annotation and processing organisations: apply to partner with Muffin Data on responsible, rights-cleared data sourcing." },
  { path: "/ai-developers", crumb: "AI developers", priority: "0.7",
    title: "For AI Developers | Share Your Dataset Requirements | Muffin Data",
    description: "AI developers and research teams: tell Muffin Data about your dataset requirements and explore responsible business data sourcing across industries." },
  { path: "/trust-governance", crumb: "Trust & governance", priority: "0.8",
    title: "Trust & Governance | Responsible Data Acquisition | Muffin Data",
    description: "How Muffin Data assesses provenance, ownership, permissions, privacy, security, quality and confidentiality before acquiring any business dataset." },
  { path: "/about", updated: "2026-12-03", crumb: "About us", priority: "0.6",
    title: "About Muffin Data | Global Business Data Acquisition Company",
    description: "Muffin Data buys eligible business data from companies worldwide and supplies it, under written agreements, to AI developers and other data buyers." },
  { path: "/insights", crumb: "Insights", priority: "0.7",
    title: "Insights | Data Acquisition, Valuation & Licensing | Muffin Data",
    description: "Guides on selling business data, data valuation, exclusivity, data rights and AI training data — from Muffin Data." },
  { path: "/faq", crumb: "FAQs", priority: "0.8", schema: "faq",
    title: "FAQs | Selling Business Data to Muffin Data",
    description: "30 answers on selling business data to Muffin Data: eligibility, evaluation, pricing, 24-month exclusivity, rights, privacy and payment." },
  { path: "/contact", crumb: "Contact", priority: "0.7",
    title: "Contact Muffin Data | hello@muffindata.online",
    description: "Contact Muffin Data about selling your company's data, a data evaluation, partnerships or AI dataset requirements. Email hello@muffindata.online." },
  { path: "/privacy-policy", crumb: "Privacy policy", priority: "0.3", parent: LEGAL,
    title: "Privacy Policy | Muffin Data", description: "How Muffin Data collects, uses and protects personal information submitted through muffindata.online." },
  { path: "/terms-of-use", crumb: "Terms of use", priority: "0.3",
    title: "Terms of Use | Muffin Data", description: "The terms that govern use of the Muffin Data website: acceptable use, intellectual property, no offer or commitment, liability and governing law." },
  { path: "/data-submission-terms", crumb: "Data submission terms", priority: "0.4", parent: LEGAL,
    title: "Data Submission Terms | Muffin Data", description: "Terms that apply when you submit information about a data asset to Muffin Data for evaluation. An enquiry is not a sale, licence or exclusivity agreement." },
  { path: "/cookie-policy", crumb: "Cookie policy", priority: "0.2", parent: LEGAL,
    title: "Cookie Policy | Muffin Data", description: "How Muffin Data uses cookies: no advertising cookies, and Google Analytics only with your consent." },
];

const industryPages = INDUSTRIES.map((i) => ({
  path: `/industries/${i.slug}`, crumb: i.short, parent: INDUSTRY, priority: "0.8", schema: "service",
  updated: i.updated, title: i.metaTitle, description: i.metaDescription, serviceName: `${i.name === "Other" ? "Specialist industry" : i.name} data acquisition`,
}));

const articlePages = ARTICLES.map((a) => ({
  path: `/insights/${a.slug}`, crumb: a.title.length > 48 ? a.title.slice(0, 46).replace(/\s\S*$/, "") + "…" : a.title, parent: INSIGHTS, priority: "0.6", schema: "article",
  title: a.metaTitle, description: a.description, headline: a.title, date: a.date, updated: a.updated,
}));

const guidePages = GUIDES.map((g) => ({
  path: g.path, crumb: g.crumb, parent: g.parent, priority: "0.8", schema: "guide",
  updated: g.updated, title: g.metaTitle, description: g.metaDescription, faqs: g.faqs,
}));

export const PAGES = [...STATIC, ...industryPages, ...articlePages, ...guidePages];
export const pageMeta = (path) => PAGES.find((p) => p.path === path);
export const NOT_FOUND_META = { path: "/404", title: "Page not found — Muffin Data", description: "The page you were looking for could not be found.", noindex: true };
