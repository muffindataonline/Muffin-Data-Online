/**
 * One source of truth for JSON-LD and og:type, used by BOTH the prerenderer
 * (scripts/prerender.mjs, static HTML) and the client (src/hooks/useSeo.js, on
 * navigation), so crawlers that render JavaScript see the same structured data
 * as those that read the static HTML.
 *
 * Plain JS, no imports from src/ (Node and Vite both load it).
 *
 *   buildSchemas(page, { site, email, faqCats }) -> array of schema.org objects
 *   ogType(page) -> "article" | "website"
 */

export const ogType = (p) => (p.schema === "article" ? "article" : "website");

const faqPage = (items) => ({
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

export function buildSchemas(p, { site, email, faqCats = [] }) {
  if (p.noindex) return [];
  const abs = (path) => site + (path === "/" ? "/" : path);
  const url = abs(p.path);
  const ORG_ID = `${site}/#organization`;
  const SITE_ID = `${site}/#website`;
  const out = [{ "@type": "WebPage", "@id": `${url}#webpage`, url, name: p.title, description: p.description, isPartOf: { "@id": SITE_ID }, inLanguage: "en" }];

  if (p.schema === "home") {
    out.push({
      "@type": "Organization", "@id": ORG_ID, name: "Muffin Data", url: `${site}/`, logo: `${site}/logo@2x.png`, email,
      description: "Muffin Data is a global business data acquisition company. It buys eligible business data directly from the companies that own it and supplies it, under written agreements, to AI developers and other qualified data buyers.",
      knowsAbout: ["Business data acquisition", "AI training data", "Data licensing", "Data provenance and rights"],
      areaServed: "Worldwide",
      contactPoint: [{ "@type": "ContactPoint", contactType: "Data acquisition enquiries", email, url: `${site}/contact`, availableLanguage: ["English"] }],
    });
    out.push({ "@type": "WebSite", "@id": SITE_ID, url: `${site}/`, name: "Muffin Data", publisher: { "@id": ORG_ID }, inLanguage: "en" });
  }
  if (p.path !== "/") out.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Home", item: `${site}/` },
      ...(p.parent && p.parent[1] !== p.path ? [{ name: p.parent[0], item: abs(p.parent[1]) }] : []),
      { name: p.crumb, item: url },
    ].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })),
  });
  if (p.schema === "service") out.push({
    "@type": "Service", name: p.serviceName ?? "Business data acquisition", serviceType: "Business data acquisition",
    description: p.description, url, provider: { "@id": ORG_ID }, areaServed: "Worldwide",
  });
  if (p.schema === "article") out.push({
    "@type": "Article", headline: p.headline, description: p.description, url, mainEntityOfPage: url,
    datePublished: p.date, dateModified: p.updated || p.date, author: { "@type": "Organization", name: "Muffin Data" },
    publisher: { "@id": ORG_ID }, image: `${site}/og-image.png`,
  });
  if (p.schema === "faq") out.push(faqPage(faqCats.flatMap((c) => c.items)));
  // Guide pages: FAQPage built only from the FAQs visibly rendered on that page.
  if (p.schema === "guide" && p.faqs?.length) out.push(faqPage(p.faqs));
  return out.map((o) => ({ "@context": "https://schema.org", ...o }));
}

/** Serialized <script> tag, safe against "</script>" in content. */
export const ldScript = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
