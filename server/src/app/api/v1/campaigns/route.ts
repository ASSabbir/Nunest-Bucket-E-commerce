export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { isWithin } from "@/lib/domain/time";
import { route } from "@/lib/http/handler";
import { toCampaign } from "@/lib/serialize";

/** Running free-delivery campaigns (the storefront shows the badge from this). */
export const GET = route({ cache: "public, max-age=0, s-maxage=60, stale-while-revalidate=300", limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async () => {
  const db = await getDb();
  return (await db.select().from(schema.campaigns).where(eq(schema.campaigns.active, true))).filter((c) => isWithin(c.startDate, c.endDate)).map(toCampaign);
});
