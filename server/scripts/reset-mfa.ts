import "./_env";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { revokeAllSessions } from "@/lib/security/session";

// Lost phone? Run on the server:  npm run admin:reset-mfa -- owner@example.com
// The admin signs in with their password and sets up 2FA again. Needs shell access to the server, by design.
async function main() {
  const email = (process.argv[2] ?? "").trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run admin:reset-mfa -- admin@example.com");
  const db = await getDb();
  const rows = await db.update(schema.admins).set({ mfaEnabled: false, mfaSecretEnc: null, recoveryHashes: [] }).where(eq(schema.admins.email, email)).returning({ id: schema.admins.id });
  if (!rows.length) throw new Error("No admin with that email.");
  await revokeAllSessions("admin", rows[0].id);
  console.log("2FA reset and all sessions signed out. They can set 2FA up again at next sign-in.");
  process.exit(0);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
