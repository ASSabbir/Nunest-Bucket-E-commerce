export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { refreshParcel } from "@/services/couriers";

export const POST = route({ auth: "admin", limit: { name: "admin-courier", max: 60, windowSec: 60, by: "user" } }, async ({ admin, params, ip }) => refreshParcel(params.id, { id: admin.id, ip }));
