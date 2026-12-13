export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { adminVerifyMfa } from "@/services/admin-auth";

/** Step 2: 6-digit authenticator code, or a one-time recovery code. */
export const POST = route({ body: z.object({ challenge: z.string().min(20).max(100), code: z.string().trim().max(10).optional(), recoveryCode: z.string().trim().max(30).optional() }).refine((b) => b.code || b.recoveryCode, "Enter a code."), limit: { name: "admin-mfa-ip", max: 30, windowSec: 900, sensitive: true } }, async ({ body, ip, req, requestId }) => {
  const { tokens, admin } = await adminVerifyMfa(body.challenge, body, { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies({ step: "done", admin }, "admin", tokens, requestId);
});
