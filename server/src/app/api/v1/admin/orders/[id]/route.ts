export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { getOrder } from "@/services/orders";

export const GET = route({ auth: "admin" }, async ({ params }) => getOrder(params.id));
