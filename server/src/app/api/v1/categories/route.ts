export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { toCategory } from "@/lib/serialize";

export const GET = route({ cache: "public, max-age=0, s-maxage=60, stale-while-revalidate=300", limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async () => {
  const db = await getDb();
  return (await db.select().from(schema.categories).where(eq(schema.categories.active, true)).orderBy(asc(schema.categories.sortOrder))).map(toCategory);
});
