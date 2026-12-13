export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { clearCookies } from "@/lib/http/respond";
import { logoutRequest } from "@/lib/security/session";

export const POST = route({}, async ({ req }) => {
  await logoutRequest(req, "customer");
  return clearCookies("customer");
});
