import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App";
import { PreviewHashSync, initialPreviewPath } from "@/components/layout/PreviewHashSync";
import "./styles/index.css";

const container = document.getElementById("root");

if (import.meta.env.VITE_PREVIEW) {
  // Single-file preview build: in-memory routing, no prerendered HTML.
  document.documentElement.classList.add("js");
  createRoot(container).render(<StrictMode><MemoryRouter initialEntries={[initialPreviewPath()]}><PreviewHashSync /><App /></MemoryRouter></StrictMode>);
} else {
  const app = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>;
  // Production pages are prerendered at build time → hydrate; otherwise (dev) render.
  if (container.hasChildNodes()) hydrateRoot(container, app);
  else createRoot(container).render(app);
}
