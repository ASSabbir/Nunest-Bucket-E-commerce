export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { rotateSession } from "@/lib/security/session";

/** Call when an API request returns 401: swaps the refresh cookie for a fresh access cookie. */
export const POST = route({ limit: { name: "refresh", max: 60, windowSec: 600 } }, async ({ req, ip, requestId }) => {
  const { tokens } = await rotateSession(req, "customer", { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies({ ok: true }, "customer", tokens, requestId);
});
