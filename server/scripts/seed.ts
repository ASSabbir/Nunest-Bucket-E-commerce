import "./_env";
import { readFileSync } from "node:fs";
import { env } from "@/lib/env";
import { getDb, schema } from "@/lib/db";
import { adminCount, createAdmin } from "@/services/admin-auth";

// Loads the demo catalogue (categories, products, banners, coupons...) from ./data. Safe to run twice (skips existing).
// Demo data is for development. In production, build your real catalogue in the admin panel instead.
const read = <T>(f: string): T => JSON.parse(readFileSync(`data/${f}`, "utf8")) as T;
const day = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };

async function main() {
  if (env().isProd && !process.argv.includes("--force")) {
    console.log("Skipping demo catalogue in production (pass --force to load it anyway).");
  } else {
    const db = await getDb();
    const cats = read<any[]>("categories.json");
    await db.insert(schema.categories).values(cats.map((c) => ({ ...c, seo: c.seo ?? null }))).onConflictDoNothing();
    const prods = read<any[]>("products.json");
    await db.insert(schema.products).values(prods.map((p) => ({ ...p, salePrice: p.salePrice ?? null, seo: p.seo ?? null, createdAt: day(p.createdAt) }))).onConflictDoNothing();
    await db.insert(schema.sliders).values(read<any[]>("sliders.json").map((s) => ({ ...s, placement: s.placement ?? null }))).onConflictDoNothing();
    await db.insert(schema.coupons).values(read<any[]>("coupons.json").map((c) => ({ ...c, code: String(c.code).toUpperCase(), usedCount: 0, restrictions: c.restrictions ?? null }))).onConflictDoNothing();
    await db.insert(schema.campaigns).values(read<any[]>("campaigns.json")).onConflictDoNothing();
    await db.insert(schema.announcements).values(read<any[]>("announcements.json").map((a) => ({ ...a, link: a.link ?? null }))).onConflictDoNothing();
    console.log(`Demo catalogue loaded: ${cats.length} categories, ${prods.length} products.`);
  }
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && (await adminCount()) === 0) {
    await createAdmin({ email: process.env.ADMIN_EMAIL, name: process.env.ADMIN_NAME || "Owner", role: "owner", password: process.env.ADMIN_PASSWORD }, {});
    console.log(`Owner account created for ${process.env.ADMIN_EMAIL}.`);
  } else if ((await adminCount()) === 0) {
    console.log("No admin yet. Run:  npm run admin:create");
  }
  process.exit(0);
}
main().catch((e) => { console.error("Seed failed:", e instanceof Error ? e.message : e); process.exit(1); });
