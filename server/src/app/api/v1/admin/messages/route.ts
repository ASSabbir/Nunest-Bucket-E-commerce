export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { desc } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";

export const GET = route({ auth: "admin" }, async () => {
  const db = await getDb();
  return (await db.select({ id: schema.contactMessages.id, name: schema.contactMessages.name, email: schema.contactMessages.email, message: schema.contactMessages.message, handled: schema.contactMessages.handled, createdAt: schema.contactMessages.createdAt }).from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(500));
});
