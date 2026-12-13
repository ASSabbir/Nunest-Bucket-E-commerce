/**
 * Confirms no admin-only code ships to storefront pages (SRS: "No admin JavaScript loads on storefront routes").
 * Run after a build:   npm run build && npm run check:bundles
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const manifestPath = ".next/app-build-manifest.json";
if (!existsSync(manifestPath)) {
  console.log("No .next/app-build-manifest.json found. Run `npm run build` first.");
  process.exit(1);
}
// Text that only exists in admin code or the chart library.
const MARKERS = ["recharts-wrapper", "Reset demo data", "nb_admin"];
const pages = JSON.parse(readFileSync(manifestPath, "utf8")).pages;
let bad = 0, checked = 0;

for (const [route, files] of Object.entries(pages)) {
  if (route.includes("/admin/")) continue; // admin pages may contain admin code
  checked++;
  for (const file of files.filter((f) => f.endsWith(".js"))) {
    const code = readFileSync(join(".next", file), "utf8");
    const hit = MARKERS.find((m) => code.includes(m));
    if (hit) { bad++; console.log(`FAIL  ${route} loads ${file} (contains "${hit}")`); }
  }
}
console.log(bad ? `\n${bad} problem(s) found.` : `OK: ${checked} storefront routes load no admin code.`);
process.exit(bad ? 1 : 0);
