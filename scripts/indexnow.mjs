/**
 * Notify search engines that support IndexNow (Bing, Yandex, Seznam, Naver…)
 * about every URL in the sitemap. Run AFTER `npm run deploy`:
 *     npm run indexnow
 * Google does not use IndexNow — submit the sitemap in Google Search Console.
 * The key file public/<KEY>.txt must be live at https://www.muffindata.online/<KEY>.txt.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "www.muffindata.online";
const keyFile = readdirSync(join(root, "public")).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("IndexNow key file not found in public/");
const key = keyFile.replace(".txt", "");
const sitemap = readFileSync(join(root, "dist/sitemap.xml"), "utf8");
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList }),
});
console.log(`IndexNow: submitted ${urlList.length} URLs → HTTP ${res.status} ${res.statusText}`);
if (res.status >= 400) console.log(await res.text());
