export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { adminMfaSetup } from "@/services/admin-auth";

/** After login says "mfa_setup": returns the secret/QR link to add to an authenticator app. */
export const POST = route({ body: z.object({ challenge: z.string().min(20).max(100) }), limit: { name: "admin-mfa-setup", max: 10, windowSec: 900, sensitive: true } }, async ({ body }) => adminMfaSetup(body.challenge));
