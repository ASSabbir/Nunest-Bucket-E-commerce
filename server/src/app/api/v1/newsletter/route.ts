export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { getDb, schema } from "@/lib/db";
import { route } from "@/lib/http/handler";
import { newId } from "@/lib/security/crypto";
import { newsletterInput } from "@/lib/validation";

/** Always answers ok (no hint whether the address was already subscribed). */
export const POST = route({ body: newsletterInput, limit: { name: "newsletter", max: 5, windowSec: 3600, sensitive: true } }, async ({ body }) => {
  const db = await getDb();
  await db.insert(schema.subscribers).values({ id: newId("sub"), email: body.email }).onConflictDoNothing();
  return { ok: true };
});
