export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { asc } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { createAdmin, publicAdmin } from "@/services/admin-auth";

/** Team management: owners only. */
export const GET = route({ auth: "admin", roles: ["owner"] }, async () => {
  const db = await getDb();
  return (await db.select().from(schema.admins).orderBy(asc(schema.admins.createdAt))).map((a) => ({ ...publicAdmin(a), disabled: a.disabled }));
});

export const POST = route({ auth: "admin", roles: ["owner"], body: z.object({ email: z.string().trim().email().max(254), name: z.string().trim().min(2).max(100), role: z.enum(["manager", "staff"]), password: z.string().min(1).max(256) }), limit: { name: "admin-create", max: 10, windowSec: 3600, by: "user", sensitive: true } }, async ({ admin, body, ip }) =>
  createAdmin(body, { id: admin.id, ip }));
