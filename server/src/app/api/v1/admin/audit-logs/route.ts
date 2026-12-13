export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { desc } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";

/** Last 500 security/business events. Owners only. */
export const GET = route({ auth: "admin", roles: ["owner"] }, async () => {
  const db = await getDb();
  return (await db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.at)).limit(500)).map((a) => ({ ...a, at: a.at.toISOString() }));
});
