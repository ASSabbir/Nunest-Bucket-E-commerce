/**
 * Lighthouse audit for the homepage, shop and a product page (mobile + desktop).
 * 1) npm run build && npm start     2) in another terminal: npm run audit
 * Needs Google Chrome installed. Targets come from the SRS (Performance 90+, LCP <= 2.5 s, TBT <= 200 ms, CLS <= 0.1).
 */
import { spawnSync } from "node:child_process";

const base = process.env.AUDIT_URL ?? "http://localhost:3000";
const pages = ["/", "/shop", "/product/premium-cotton-socks"];
let failed = false;

for (const path of pages) {
  for (const device of ["mobile", "desktop"]) {
    const args = ["-y", "lighthouse", base + path, "--output=json", "--output-path=stdout", "--quiet",
      "--only-categories=performance,accessibility,best-practices,seo", "--chrome-flags=--headless=new --no-sandbox"];
    if (device === "desktop") args.push("--preset=desktop");
    const run = spawnSync("npx", args, { encoding: "utf8", maxBuffer: 1e9, shell: process.platform === "win32" });
    let report;
    try { report = JSON.parse(run.stdout); } catch { console.log(`${device} ${path}: Lighthouse failed to run. Is Chrome installed and the server running?\n${run.stderr}`); failed = true; continue; }

    const score = (c) => Math.round(report.categories[c].score * 100);
    const num = (id) => report.audits[id].numericValue;
    const perf = score("performance"), a11y = score("accessibility");
    const lcp = num("largest-contentful-paint") / 1000, tbt = num("total-blocking-time"), cls = num("cumulative-layout-shift");
    const ok = perf >= 90 && a11y >= 90 && lcp <= 2.5 && tbt <= 200 && cls <= 0.1;
    if (!ok) failed = true;
    console.log(`${ok ? "PASS" : "FAIL"}  ${device.padEnd(7)} ${path.padEnd(32)} perf ${perf}  a11y ${a11y}  best-practices ${score("best-practices")}  seo ${score("seo")}  LCP ${lcp.toFixed(1)}s  TBT ${Math.round(tbt)}ms  CLS ${cls.toFixed(3)}`);
  }
}
process.exit(failed ? 1 : 0);
