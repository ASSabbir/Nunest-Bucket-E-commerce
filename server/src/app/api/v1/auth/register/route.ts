export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { emailField, phoneField } from "@/lib/validation";
import { registerCustomer } from "@/services/customer-auth";

/** Create a customer account with email + password and sign in. */
export const POST = route({
  body: z.object({ name: z.string().trim().min(2).max(100), email: emailField, phone: phoneField, password: z.string().min(8).max(128) }),
  limit: { name: "cust-register-ip", max: 10, windowSec: 3600, sensitive: true },
}, async ({ body, ip, req, requestId }) => {
  const { tokens, customer } = await registerCustomer(body, { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies(customer, "customer", tokens, requestId);
});