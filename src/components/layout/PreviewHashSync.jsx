import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes";

/**
 * Preview build only. Keeps the in-memory route and the URL hash in sync so
 * each page has its own shareable link, e.g. …#how-it-works.
 * Hashes that aren't page names (in-page anchors like #process) are ignored.
 */
const NAMES = new Set(ROUTES.map((r) => r.path.slice(1)));
export const initialPreviewPath = () => {
  const h = typeof location !== "undefined" ? location.hash.slice(1) : "";
  return NAMES.has(h) ? `/${h}` : "/";
};

export function PreviewHashSync() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const name = pathname.slice(1);
    const current = location.hash.slice(1);
    if (name && NAMES.has(name) && current !== name) history.replaceState(null, "", `#${name}`);
    if (!name && NAMES.has(current)) history.replaceState(null, "", location.pathname + location.search);
  }, [pathname]);
  useEffect(() => {
    const onHash = () => { const h = location.hash.slice(1); if (NAMES.has(h)) navigate(`/${h}`); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [navigate]);
  return null;
}
