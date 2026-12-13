export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { toProduct } from "@/lib/serialize";

/** Public catalogue: ACTIVE products only (drafts never leave the server). */
export const GET = route({ cache: "public, max-age=0, s-maxage=30, stale-while-revalidate=120", limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async () => {
  const db = await getDb();
  const rows = await db.select().from(schema.products).where(eq(schema.products.status, "active")).orderBy(desc(schema.products.createdAt)).limit(2000);
  return rows.map(toProduct);
});
