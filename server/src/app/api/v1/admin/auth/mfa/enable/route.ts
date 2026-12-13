export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { adminMfaEnable } from "@/services/admin-auth";

/** Confirms the first code, turns 2FA on, signs in, and returns 10 recovery codes (shown once). */
export const POST = route({ body: z.object({ challenge: z.string().min(20).max(100), code: z.string().trim().regex(/^\d{6}$/) }), limit: { name: "admin-mfa-enable", max: 10, windowSec: 900, sensitive: true } }, async ({ body, ip, req, requestId }) => {
  const r = await adminMfaEnable(body.challenge, body.code, { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies({ step: "done", admin: r.admin, recoveryCodes: r.recoveryCodes }, "admin", r.tokens, requestId);
});
