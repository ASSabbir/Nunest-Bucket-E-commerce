export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { getDb, schema } from "@/lib/db";
import { badRequest, notFound } from "@/lib/errors";
import { route } from "@/lib/http/handler";
import { revokeAllSessions } from "@/lib/security/session";

/** Disable or re-enable a team member (disabling signs them out everywhere at once). */
export const PATCH = route({ auth: "admin", roles: ["owner"], body: z.object({ disabled: z.boolean() }) }, async ({ admin, body, params, ip }) => {
  if (params.id === admin.id) throw badRequest("You cannot disable your own account.");
  const db = await getDb();
  const rows = await db.update(schema.admins).set({ disabled: body.disabled }).where(eq(schema.admins.id, params.id)).returning({ id: schema.admins.id });
  if (!rows.length) throw notFound("Admin not found.");
  if (body.disabled) await revokeAllSessions("admin", params.id);
  await audit({ actorType: "admin", actorId: admin.id, action: body.disabled ? "admin.disable" : "admin.enable", entity: "admin", entityId: params.id, ip });
  return { ok: true };
});
