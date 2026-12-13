export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { loginCustomer } from "@/services/customer-auth";

/** Sign in with email + password. Same error for a wrong email and a wrong password. */
export const POST = route({
  body: z.object({ email: z.string().trim().max(254), password: z.string().min(1).max(128) }),
  limit: { name: "cust-login-ip", max: 30, windowSec: 900, sensitive: true },
}, async ({ body, ip, req, requestId }) => {
  const { tokens, customer } = await loginCustomer(body.email, body.password, { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies(customer, "customer", tokens, requestId);
});