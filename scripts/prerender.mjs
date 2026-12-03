/**
 * Post-build static site generation (SSG).
 *  1. Renders every route with React on the server (dist-ssr/entry-server.js)
 *     and writes dist/<route>/index.html containing the FULL page content, plus
 *     route-specific <title>, description, canonical, Open Graph & Twitter tags.
 *  2. Adds JSON-LD: Organization + WebSite (home), WebPage (all), BreadcrumbList
 *     (inner pages), Service (sell + industry pages), Article (insights), FAQPage (/faq
 *     and guide pages, from their visible FAQs).
 *  3. Writes dist/404.html (served with HTTP 404) and dist/sitemap.xml.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CANONICAL_ORIGIN } from "../shared/canonical.js";
import { buildSchemas, ldScript, ogType } from "../shared/structured-data.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = CANONICAL_ORIGIN; // https://www.muffindata.online
const EMAIL = "hello@muffindata.online";
const { PAGES, NOT_FOUND_META } = await import(pathToFileURL(join(root, "src/content/pages.js")).href);
const faqCats = JSON.parse(readFileSync(join(root, "src/content/faqs.json"), "utf8"));
const template = readFileSync(join(root, "dist/index.html"), "utf8");
const { render } = await import(pathToFileURL(join(root, "dist-ssr/entry-server.js")).href);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const abs = (path) => SITE + (path === "/" ? "/" : path);

// Preload the two Latin font files used above the fold (headings: Inter Tight, body: Inter).
// Without this, the late swap from the fallback font shifted the desktop hero (CLS ≈ 0.1).
const PRELOAD_FONTS = readdirSync(join(root, "dist/assets"))
  .filter((f) => /^inter(-tight)?-latin-wght-normal-.*\.woff2$/.test(f))
  .map((f) => `\n    <link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
  .join("");

// JSON-LD and og:type come from the same module the client uses on navigation.
const schemas = (p) => buildSchemas(p, { site: SITE, email: EMAIL, faqCats }).map((o) => `\n    ${ldScript(o)}`).join("");

function page(p, bodyHtml) {
  const url = abs(p.path);
  const head = `${PRELOAD_FONTS}
    <title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.description)}" />
    ${p.noindex ? "" : `<link rel="canonical" href="${url}" />\n`}    <meta property="og:type" content="${ogType(p)}" />
    <meta property="og:title" content="${esc(p.title)}" />
    <meta property="og:description" content="${esc(p.description)}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:title" content="${esc(p.title)}" />
    <meta name="twitter:description" content="${esc(p.description)}" />
    <meta name="robots" content="${p.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}" />${p.noindex ? "" : schemas(p)}`;
  return template
    .replace(/<!--SEO:START-->[\s\S]*?<!--SEO:END-->/, head)
    .replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
}

for (const p of PAGES) {
  const html = page(p, await render(p.path));
  const out = p.path === "/" ? join(root, "dist/index.html") : join(root, "dist", p.path, "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}

writeFileSync(join(root, "dist/404.html"), page(NOT_FOUND_META, await render("/__not_found__")));

// <lastmod> only where a real content date exists: a page's `updated` date (set by hand
// when its visible content materially changes) or an article's publication date.
// A build date on every page is inaccurate, and Google ignores unreliable lastmod values.
writeFileSync(join(root, "dist/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.filter((p) => !p.noindex).map((p) => `  <url><loc>${abs(p.path)}</loc>${p.updated || p.date ? `<lastmod>${p.updated || p.date}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);
rmSync(join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`✓ prerendered ${PAGES.length} pages + 404.html + sitemap.xml`);
