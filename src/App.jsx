import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import Home from "@/pages/Home";
import { ROUTES, loadNotFound } from "@/routes";

function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-champagne border-t-gold" />
    </div>
  );
}

/** Browser: lazy-loaded pages (one lazy component per loader, shared by routes using the same page). */
const byLoader = new Map();
const lazyPages = Object.fromEntries(ROUTES.map((r) => {
  if (!byLoader.has(r.load)) byLoader.set(r.load, lazy(r.load));
  return [r.path, byLoader.get(r.load)];
}));
const LazyNotFound = lazy(loadNotFound);

/** `pages`/`NotFound` can be injected (eager) by the prerenderer. */
export default function App({ pages = lazyPages, NotFound = LazyNotFound }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          {Object.entries(pages).map(([path, C]) => <Route key={path} path={path.slice(1)} element={<C />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
