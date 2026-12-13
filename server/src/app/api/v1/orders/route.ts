export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { authenticate } from "@/lib/security/session";
import { placeOrderInput } from "@/lib/validation";
import { placeOrder } from "@/services/orders";
import { rateLimit } from "@/lib/security/ratelimit";
import { env } from "@/lib/env";

/**
 * Place a Cash on Delivery order. Guests may order (unless REQUIRE_CUSTOMER_LOGIN_FOR_ORDERS).
 * Send an "Idempotency-Key" header (random 16+ chars, one per checkout attempt) to make retries safe.
 */
export const POST = route({ body: placeOrderInput }, async ({ req, body, ip }) => {
  await rateLimit("order-ip", ip, env().ORDERS_PER_IP_PER_HOUR, 3600, true);
  await rateLimit("order-phone", body.customer.phone, 6, 3600, true);
  const me = await authenticate(req, "customer");
  return placeOrder(body, { ip, customerId: me?.sub, idempotencyKey: req.headers.get("idempotency-key") ?? undefined });
});
