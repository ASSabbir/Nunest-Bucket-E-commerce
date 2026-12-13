export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { isWithin } from "@/lib/domain/time";
import { route } from "@/lib/http/handler";
import { toSlider } from "@/lib/serialize";

/** Only active banners that are inside their start/end dates. */
export const GET = route({ cache: "public, max-age=0, s-maxage=60, stale-while-revalidate=300", limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async () => {
  const db = await getDb();
  const rows = await db.select().from(schema.sliders).where(eq(schema.sliders.active, true)).orderBy(asc(schema.sliders.position));
  return rows.filter((s) => isWithin(s.startDate, s.endDate)).map(toSlider);
});
