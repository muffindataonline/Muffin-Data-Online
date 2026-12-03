/** Preview build only: inline logo/icon PNGs as data URIs so the single HTML file is fully self-contained. */
import { readFileSync, writeFileSync } from "node:fs";
const uri = (f) => `data:image/png;base64,${readFileSync(`public/${f}`).toString("base64")}`;
const file = "dist-preview/index.html";
let s = readFileSync(file, "utf8");
for (const f of ["logo-light@2x.png", "logo-light.png", "logo@2x.png", "logo.png"]) s = s.replaceAll("/" + f, uri(f));
s = s.replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g, "").replace(/<script src="\/js-flag.js"><\/script>/, "");
s = s.replace("<title>", `<link rel="icon" href="${uri("icon-192.png")}"><title>`);
writeFileSync(file, s);
console.log(`✓ preview: ${(s.length / 1024).toFixed(0)} KB`);
