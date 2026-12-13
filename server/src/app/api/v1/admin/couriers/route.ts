export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { courierOverview } from "@/services/couriers";

/** { providers: {steadfast,pathao,redx: connected?}, simulationAllowed, shipments: [...] } */
export const GET = route({ auth: "admin" }, async () => courierOverview());
