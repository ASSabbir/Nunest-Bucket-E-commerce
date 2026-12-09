/**
 * `npm run dev`: starts Next.js with Turbopack (much faster compiling), then visits every page once
 * in the background. In development Next compiles a page the first time it is opened, which is the
 * short pause you notice on first navigation. Warming them up removes that pause.
 * (A production build, `npm run build && npm start`, has no such pause at all.)
 */
import { spawn } from "node:child_process";

const child = spawn("npx", ["next", "dev", "--turbopack", ...process.argv.slice(2)], { stdio: ["inherit", "pipe", "inherit"], shell: true });
process.on("SIGINT", () => child.kill());
process.on("SIGTERM", () => child.kill());
child.on("exit", (code) => process.exit(code ?? 0));

const store = ["/", "/shop", "/categories", "/category/socks", "/product/premium-cotton-socks", "/cart", "/checkout", "/track-order", "/account", "/about", "/contact", "/sitemap.xml"];
const admin = ["/admin", "/admin/products", "/admin/categories", "/admin/sliders", "/admin/announcements", "/admin/coupons", "/admin/campaigns", "/admin/orders", "/admin/couriers", "/admin/customers", "/admin/analytics"];

let started = false;
child.stdout.on("data", (chunk) => {
  const text = chunk.toString();
  process.stdout.write(text);
  const port = /localhost:(\d+)/.exec(text)?.[1];
  if (!started && port && /Ready|Local:/i.test(text)) { started = true; setTimeout(() => warm(port), 500); }
});

async function warm(port) {
  const base = `http://localhost:${port}`;
  console.log("\n  Warming up pages so the first click on each is instant...");
  const started = Date.now();
  for (const [paths, cookie] of [[store, ""], [admin, "nb_admin=1"]]) {
    for (const path of paths) {
      try { await fetch(base + path, { headers: cookie ? { cookie } : {}, signal: AbortSignal.timeout(120000) }); } catch { /* ignore, it is only a warm-up */ }
    }
  }
  console.log(`  Warm-up finished in ${Math.round((Date.now() - started) / 1000)}s. All pages are ready.\n`);
}
