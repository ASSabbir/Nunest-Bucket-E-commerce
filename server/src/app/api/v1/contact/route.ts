export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { getDb, schema } from "@/lib/db";
import { cleanText } from "@/lib/domain/sanitize";
import { route } from "@/lib/http/handler";
import { newId } from "@/lib/security/crypto";
import { contactInput } from "@/lib/validation";

export const POST = route({ body: contactInput, limit: { name: "contact", max: 3, windowSec: 3600, sensitive: true } }, async ({ body, ip }) => {
  const db = await getDb();
  await db.insert(schema.contactMessages).values({ id: newId("msg"), name: cleanText(body.name, 100), email: body.email, message: cleanText(body.message, 3000), ip: ip.slice(0, 64) });
  return { ok: true };
});
