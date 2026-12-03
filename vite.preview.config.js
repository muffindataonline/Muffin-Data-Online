/**
 * Preview build: one self-contained HTML file (all JS/CSS/fonts inlined) for
 * sharing a clickable preview. Uses in-memory routing and simulated form
 * submissions (no backend). Not used for production.
 */
import { defineConfig, mergeConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import base from "./vite.config";

export default mergeConfig(base, defineConfig({
  plugins: [viteSingleFile()],
  define: { "import.meta.env.VITE_PREVIEW": JSON.stringify("1") },
  build: { outDir: "dist-preview", assetsInlineLimit: 100_000_000, cssCodeSplit: false },
}));
