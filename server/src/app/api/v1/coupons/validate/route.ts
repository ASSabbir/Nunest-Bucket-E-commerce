export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { previewCoupon } from "@/services/orders";
import { validateCouponInput } from "@/lib/validation";

/** Check a coupon against real server prices. Rate limited so codes cannot be guessed in bulk. */
export const POST = route({ body: validateCouponInput, limit: { name: "coupon", max: 20, windowSec: 600, sensitive: true } }, async ({ body }) => previewCoupon(body.code, body.items));
