export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { route } from "@/lib/http/handler";

export const PATCH = route({ auth: "admin", body: z.object({ handled: z.boolean() }) }, async ({ params, body }) => {
  const db = await getDb();
  const rows = await db.update(schema.contactMessages).set({ handled: body.handled }).where(eq(schema.contactMessages.id, params.id)).returning({ id: schema.contactMessages.id });
  if (!rows.length) throw notFound();
  return { ok: true };
});
