/**
 * Form pre-selection without crawlable parameter URLs.
 *
 * Internal links pass pre-selected form values (industry, topic…) in React Router
 * navigation state, so the rendered <a href> is the clean canonical URL
 * (e.g. /sell-your-data#form) and search engines don't discover one URL per
 * industry. Query parameters (?industry=…, ?topic=…, ?country=…) are STILL read
 * as a fallback, so existing bookmarks, emails, ads and external links keep
 * working; those URLs canonicalise to the clean page.
 */
import { useLocation, useSearchParams } from "react-router-dom";

/** Link props for a form page with pre-selected values: <Link {...prefillLink("/sell-your-data#form", { industry })} /> */
export const prefillLink = (to, prefill) => ({ to, state: { prefill } });

/** Returns a reader: get(key) → pre-selected value from link state, else from the query string, else "". */
export function usePrefill() {
  const { state } = useLocation();
  const [params] = useSearchParams();
  return (key) => state?.prefill?.[key] ?? params.get(key) ?? "";
}
