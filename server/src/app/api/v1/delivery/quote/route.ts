export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { deliveryZones, resolveZone } from "@/lib/domain/locations";
import { badRequest } from "@/lib/errors";
import { route } from "@/lib/http/handler";

/** GET /delivery/quote?districtId=dhaka&upazilaId=savar -> zone and fee. */
export const GET = route({ limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async ({ query }) => {
  const d = query.get("districtId") ?? "", u = query.get("upazilaId") ?? "";
  if (!/^[a-z0-9-]{1,60}$/.test(d) || !/^[a-z0-9-]{1,80}$/.test(u)) throw badRequest("districtId and upazilaId are required.");
  const zone = resolveZone(d, u);
  return { zone, label: deliveryZones[zone].label, fee: deliveryZones[zone].charge };
});
