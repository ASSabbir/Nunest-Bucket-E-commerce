export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { desc } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { toCustomer } from "@/lib/serialize";

export const GET = route({ auth: "admin" }, async () => {
  const db = await getDb();
  return (await db.select().from(schema.customers).orderBy(desc(schema.customers.createdAt)).limit(5000)).map(toCustomer);
});
