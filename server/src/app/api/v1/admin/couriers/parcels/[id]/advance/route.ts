export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { advanceParcel } from "@/services/couriers";

export const POST = route({ auth: "admin", limit: { name: "admin-courier", max: 60, windowSec: 60, by: "user" } }, async ({ admin, params, ip }) => advanceParcel(params.id, { id: admin.id, ip }));
