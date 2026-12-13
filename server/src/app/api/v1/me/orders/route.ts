export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { toCustomerOrder } from "@/lib/serialize";

/** Orders placed while signed in to this account. (A phone number alone is never enough to see an order.) */
export const GET = route({ auth: "customer" }, async ({ customer }) => {
  const db = await getDb();
  return (await db.select().from(schema.orders).where(eq(schema.orders.customerId, customer.id)).orderBy(desc(schema.orders.createdAt)).limit(200)).map(toCustomerOrder);
});