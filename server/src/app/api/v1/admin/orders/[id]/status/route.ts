export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { statusInput } from "@/lib/validation";
import { updateOrderStatus } from "@/services/orders";

export const POST = route({ auth: "admin", body: statusInput, limit: { name: "admin-write", max: 300, windowSec: 60, by: "user" } }, async ({ admin, params, body, ip }) =>
  updateOrderStatus(params.id, body.status, { id: admin.id, label: "admin", ip }, body.note));
