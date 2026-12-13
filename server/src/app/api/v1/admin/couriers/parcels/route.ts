export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { parcelInput } from "@/lib/validation";
import { bookParcel } from "@/services/couriers";

export const POST = route({ auth: "admin", roles: ["owner", "manager", "staff"], body: parcelInput, limit: { name: "admin-courier", max: 60, windowSec: 60, by: "user" } }, async ({ admin, body, ip }) =>
  bookParcel(body.orderId, body.provider, { id: admin.id, ip }));
