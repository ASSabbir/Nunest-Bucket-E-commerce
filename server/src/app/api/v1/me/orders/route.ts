export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { toCustomerOrder } from "@/lib/serialize";
import { getMe } from "@/services/customer-auth";

/** All orders placed with this verified phone number (including earlier guest orders). */
export const GET = route({ auth: "customer" }, async ({ customer }) => {
  const me = await getMe(customer.id);
  const db = await getDb();
  return (await db.select().from(schema.orders).where(eq(schema.orders.customerPhone, me.phone)).orderBy(desc(schema.orders.createdAt)).limit(200)).map(toCustomerOrder);
});
