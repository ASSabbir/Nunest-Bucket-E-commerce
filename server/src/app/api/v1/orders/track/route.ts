export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/security/ratelimit";
import { toCustomerOrder } from "@/lib/serialize";
import { trackInput } from "@/lib/validation";
import { trackOrder } from "@/services/orders";

/** Customer lookup by order number + phone. Rate limited; one generic error for every miss. */
export const POST = route({ body: trackInput, limit: { name: "track-ip", max: 15, windowSec: 900, sensitive: true } }, async ({ body }) => {
  await rateLimit("track-phone", body.phone, 15, 900, true);
  return toCustomerOrder(await trackOrder(body.orderNumber, body.phone));
});
