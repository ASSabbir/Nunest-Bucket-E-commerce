export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { changeAdminPassword } from "@/services/admin-auth";

export const POST = route({ auth: "admin", body: z.object({ currentPassword: z.string().min(1).max(256), newPassword: z.string().min(1).max(256) }), limit: { name: "admin-pw", max: 5, windowSec: 900, by: "user", sensitive: true } }, async ({ admin, body, ip }) => {
  await changeAdminPassword(admin.id, admin.sid, body.currentPassword, body.newPassword, ip);
  return { ok: true };
});
