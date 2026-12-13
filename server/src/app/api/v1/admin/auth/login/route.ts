export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { adminLogin } from "@/services/admin-auth";

/** Step 1. Returns { step: "done" | "mfa" | "mfa_setup", challenge? }. */
export const POST = route({ body: z.object({ email: z.string().trim().max(254), password: z.string().min(1).max(256) }), limit: { name: "admin-login-ip", max: 20, windowSec: 900, sensitive: true } }, async ({ body, ip, req, requestId }) => {
  const r = await adminLogin(body.email, body.password, { ip, ua: req.headers.get("user-agent") ?? "" });
  if (r.step === "done") return withCookies({ step: "done", admin: r.admin }, "admin", r.tokens, requestId);
  return { step: r.step, challenge: r.challenge };
});
