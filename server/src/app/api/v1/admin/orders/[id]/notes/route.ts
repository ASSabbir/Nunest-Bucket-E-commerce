export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { noteInput } from "@/lib/validation";
import { addOrderNote } from "@/services/orders";

export const POST = route({ auth: "admin", body: noteInput, limit: { name: "admin-write", max: 300, windowSec: 60, by: "user" } }, async ({ admin, params, body, ip }) =>
  addOrderNote(params.id, body.note, { id: admin.id, name: admin.name, ip }));
