export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { analyticsSummary } from "@/services/analytics";

/** GET /admin/analytics?days=30  (0 = all time) */
export const GET = route({ auth: "admin", roles: ["owner", "manager"] }, async ({ query }) => {
  const days = Math.min(Math.max(Number(query.get("days") ?? 30) || 0, 0), 3650);
  return analyticsSummary(days);
});
