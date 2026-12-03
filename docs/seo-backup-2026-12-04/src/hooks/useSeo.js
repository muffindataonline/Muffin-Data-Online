import { useEffect } from "react";
import { SITE } from "@/config/site";
import { PAGES, NOT_FOUND_META } from "@/content/pages.js";

function setMeta(selector, attr, key, content) {
  let el = document.head.querySelector(selector);
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", content);
}

/** Keeps <title>, description, canonical, OG and Twitter tags in sync on client-side navigation. */
export function useSeo(path) {
  useEffect(() => {
    const meta = PAGES.find((p) => p.path === path) ?? NOT_FOUND_META;
    const url = SITE.url + (meta.path === "/" ? "/" : meta.path);
    document.title = meta.title;
    setMeta('meta[name="description"]', "name", "description", meta.description);
    setMeta('meta[property="og:title"]', "property", "og:title", meta.title);
    setMeta('meta[property="og:description"]', "property", "og:description", meta.description);
    setMeta('meta[property="og:url"]', "property", "og:url", url);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", meta.title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", meta.description);
    setMeta('meta[name="robots"]', "name", "robots", meta.noindex ? "noindex,follow" : "index,follow");
    // Canonical is always the clean, parameter-free URL on https://www — never the
    // current location (so ?industry=… etc. consolidate). No canonical on noindex pages (404).
    let link = document.head.querySelector('link[rel="canonical"]');
    if (meta.noindex) { link?.remove(); return; }
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
    link.href = url;
  }, [path]);
}
