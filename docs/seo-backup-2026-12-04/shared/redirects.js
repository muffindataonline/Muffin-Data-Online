/**
 * Permanent (301) redirects for retired URLs, served by the Worker.
 * Every key must also be listed in wrangler.jsonc → assets.run_worker_first
 * (tests/site.test.js checks this) so the Worker sees the request first.
 */
export const REDIRECTS = {
  // Retired valuation calculator → evaluation request
  "/calculator": "/get-a-data-evaluation",
  // Licensing-era pages → acquisition pages
  "/how-licensing-works": "/how-it-works",
  "/data-we-license": "/what-data-we-buy",
  "/get-a-quote": "/sell-your-data",
  "/operating-companies": "/sell-your-data",
  "/acquired-dormant-companies": "/sell-your-data",
  "/closing-companies": "/insights/selling-data-when-closing-a-business",
  "/trust": "/trust-governance",
  "/de-identification-standard": "/trust-governance",
  "/data-rights-india": "/trust-governance",
  "/licence-terms": "/exclusivity-agreement",
  "/for-ai-labs": "/ai-developers",
  "/refer-a-company": "/contact",
  "/disclaimer": "/terms-of-use",
  // Regional buyer directories merged into one hub (Dec 2026 SEO consolidation)
  "/data-buying-companies-usa": "/data-buying-companies",
  "/data-buying-companies-canada": "/data-buying-companies",
  "/data-buying-companies-north-america": "/data-buying-companies",
  "/data-buying-companies-worldwide": "/data-buying-companies",
  // Older legacy URLs
  "/data-protection": "/trust-governance",
  "/referrals": "/contact",
  "/join": "/sell-your-data",
  "/privacy": "/privacy-policy",
  "/terms": "/terms-of-use",
};
