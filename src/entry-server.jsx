/**
 * Build-time static rendering. scripts/prerender.mjs calls render(url) for each
 * route so the full page content is in the HTML that search engines receive.
 */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { ROUTES, loadNotFound } from "./routes";

export async function render(url) {
  const mods = await Promise.all(ROUTES.map((r) => r.load()));
  const pages = Object.fromEntries(ROUTES.map((r, i) => [r.path, mods[i].default]));
  const NotFound = (await loadNotFound()).default;
  return renderToString(
    <StaticRouter location={url}>
      <App pages={pages} NotFound={NotFound} />
    </StaticRouter>,
  );
}
