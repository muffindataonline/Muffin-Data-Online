/**
 * Centralised per-route SEO metadata lives in src/content/pages.json so it can be
 * read both at runtime (client navigation, see useSeo) and at build time by
 * scripts/prerender-meta.mjs, which writes a static HTML file per route with the
 * correct <title>, description, canonical, Open Graph and Twitter tags, and
 * generates sitemap.xml.
 */
import pages from "@/content/pages.json";

export const PAGES = pages;
export const NOT_FOUND_META = { path: "/404", title: "Page not found — Muffin Data", description: "The page you were looking for could not be found.", noindex: true };
