export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";

/** Liveness: the process is up. No secrets, no dependencies. */
export const GET = route({}, async () => ({ ok: true }));
