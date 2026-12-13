export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { phoneField } from "@/lib/validation";
import { requestOtp } from "@/services/customer-auth";

export const POST = route({ body: z.object({ phone: phoneField }), limit: { name: "otp-ip", max: 10, windowSec: 3600, sensitive: true } }, async ({ body, ip, req }) =>
  requestOtp(body.phone, { ip, ua: req.headers.get("user-agent") ?? "" }));
