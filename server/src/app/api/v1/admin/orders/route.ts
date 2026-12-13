export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { ORDER_STATUSES } from "@/lib/domain/status";
import { listOrders } from "@/services/orders";
import { NextResponse } from "next/server";

/** GET /admin/orders?status=&q=&limit=&offset=  -> Order[]  (total in the X-Total-Count header). Default limit 1000. */
export const GET = route({ auth: "admin" }, async ({ query }) => {
  const status = query.get("status") ?? undefined;
  const limit = Math.min(Math.max(Number(query.get("limit") ?? 1000) || 1000, 1), 5000);
  const offset = Math.max(Number(query.get("offset") ?? 0) || 0, 0);
  const q = (query.get("q") ?? "").trim().slice(0, 60) || undefined;
  const { rows, total } = await listOrders({ status: status && ORDER_STATUSES.includes(status as never) ? status : undefined, q, limit, offset });
  return NextResponse.json(rows, { headers: { "X-Total-Count": String(total), "Cache-Control": "no-store" } });
});
