export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { phoneField } from "@/lib/validation";
import { verifyOtp } from "@/services/customer-auth";

export const POST = route({ body: z.object({ phone: phoneField, code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."), name: z.string().trim().min(2).max(100).optional() }), limit: { name: "otp-verify-ip", max: 30, windowSec: 3600, sensitive: true } }, async ({ body, ip, req, requestId }) => {
  const { tokens, customer } = await verifyOtp(body.phone, body.code, body.name, { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies(customer, "customer", tokens, requestId);
});
