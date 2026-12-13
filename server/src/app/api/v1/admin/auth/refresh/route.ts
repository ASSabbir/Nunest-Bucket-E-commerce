export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { withCookies } from "@/lib/http/respond";
import { rotateSession } from "@/lib/security/session";

export const POST = route({ limit: { name: "admin-refresh", max: 60, windowSec: 600, sensitive: true } }, async ({ req, ip, requestId }) => {
  const { tokens } = await rotateSession(req, "admin", { ip, ua: req.headers.get("user-agent") ?? "" });
  return withCookies({ ok: true }, "admin", tokens, requestId);
});
