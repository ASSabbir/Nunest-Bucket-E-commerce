import { eq, sql } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { getDb, schema } from "@/lib/db";
import type { Role } from "@/lib/domain/types";
import { env } from "@/lib/env";
import { badRequest, conflict, HttpError, tooMany, unauthorized } from "@/lib/errors";
import { kv } from "@/lib/kv";
import { decrypt, encrypt, hmac, newId, randomToken, sha256 } from "@/lib/security/crypto";
import { assertStrongPassword, fakeVerify, hashPassword, verifyPassword } from "@/lib/security/password";
import { rateLimit } from "@/lib/security/ratelimit";
import { createSession, revokeAllSessions, type Meta } from "@/lib/security/session";
import { generateRecoveryCodes, generateSecret, otpauthUrl, verifyTotp } from "@/lib/security/totp";

const GENERIC = "Incorrect email or password.";
const LOCK_AFTER = 10;
const LOCK_MINUTES = 15;
const CHALLENGE_TTL = 300;

type AdminRow = typeof schema.admins.$inferSelect;
interface Challenge { adminId: string; purpose: "mfa" | "enroll" }

export const publicAdmin = (a: AdminRow) => ({ id: a.id, email: a.email, name: a.name, role: a.role as Role, mfaEnabled: a.mfaEnabled, lastLoginAt: a.lastLoginAt?.toISOString() ?? null });

async function newChallenge(c: Challenge): Promise<string> {
  const token = randomToken(32);
  await kv().set(`chal:${sha256(token)}`, JSON.stringify(c), CHALLENGE_TTL);
  return token;
}

/** Look up a challenge, counting attempts (max 5), so a stolen challenge cannot be brute forced. */
async function useChallenge(token: string, purpose: Challenge["purpose"], consume = false): Promise<Challenge> {
  const h = sha256(token);
  const tries = await kv().incr(`chal-try:${h}`, CHALLENGE_TTL);
  if (tries > 8) { await kv().del(`chal:${h}`); throw tooMany(CHALLENGE_TTL); }
  const raw = consume ? await kv().getDel(`chal:${h}`) : await kv().get(`chal:${h}`);
  if (!raw) throw unauthorized("That sign-in step expired. Please start again.");
  const c = JSON.parse(raw) as Challenge;
  if (c.purpose !== purpose) throw unauthorized("That sign-in step expired. Please start again.");
  return c;
}

async function finishLogin(admin: AdminRow, meta: Meta) {
  const db = await getDb();
  await db.update(schema.admins).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(schema.admins.id, admin.id));
  const tokens = await createSession("admin", admin.id, meta);
  await audit({ actorType: "admin", actorId: admin.id, action: "auth.login", ip: meta.ip });
  return { tokens, admin: publicAdmin({ ...admin, lastLoginAt: new Date() }) };
}

export type LoginResult =
  | { step: "done"; tokens: Awaited<ReturnType<typeof createSession>>; admin: ReturnType<typeof publicAdmin> }
  | { step: "mfa"; challenge: string }
  | { step: "mfa_setup"; challenge: string };

/** Step 1: email + password. Same error and similar timing whether the email exists or not. */
export async function adminLogin(email: string, password: string, meta: Meta): Promise<LoginResult> {
  email = email.trim().toLowerCase();
  await rateLimit("admin-login-pair", `${sha256(email)}:${meta.ip}`, 5, 900, true);
  await rateLimit("admin-login-email", sha256(email), 30, 3600, true);

  const db = await getDb();
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.email, email)).limit(1);
  if (!admin || admin.disabled) {
    await fakeVerify(password);
    await audit({ actorType: "system", action: "auth.login_failed", ip: meta.ip, meta: { reason: admin ? "disabled" : "unknown_email" } });
    throw unauthorized(GENERIC);
  }
  if (admin.lockedUntil && admin.lockedUntil > new Date()) {
    await fakeVerify(password);
    throw new HttpError(429, "locked", "Too many failed attempts. Try again in a few minutes.", { "Retry-After": "900" });
  }
  if (!(await verifyPassword(admin.passwordHash, password))) {
    const fails = admin.failedLogins + 1;
    await db.update(schema.admins).set({ failedLogins: fails, lockedUntil: fails >= LOCK_AFTER ? new Date(Date.now() + LOCK_MINUTES * 60_000) : admin.lockedUntil }).where(eq(schema.admins.id, admin.id));
    await audit({ actorType: "admin", actorId: admin.id, action: "auth.login_failed", ip: meta.ip });
    throw unauthorized(GENERIC);
  }
  if (admin.mfaEnabled) return { step: "mfa", challenge: await newChallenge({ adminId: admin.id, purpose: "mfa" }) };
  if (env().REQUIRE_ADMIN_MFA) return { step: "mfa_setup", challenge: await newChallenge({ adminId: admin.id, purpose: "enroll" }) };
  return { step: "done", ...(await finishLogin(admin, meta)) };
}

const normRecovery = (c: string) => c.trim().toLowerCase().replace(/\s+/g, "");

/** Step 2: authenticator code or one-time recovery code. */
export async function adminVerifyMfa(challenge: string, input: { code?: string; recoveryCode?: string }, meta: Meta) {
  const ch = await useChallenge(challenge, "mfa");
  const db = await getDb();
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, ch.adminId)).limit(1);
  if (!admin || admin.disabled || !admin.mfaEnabled || !admin.mfaSecretEnc) throw unauthorized();
  await rateLimit("admin-mfa", admin.id, 10, 900, true);

  let ok = false;
  if (input.code) {
    const counter = verifyTotp(decrypt(admin.mfaSecretEnc), input.code.trim());
    // A code can be used once: replaying a sniffed code within its window is refused.
    if (counter !== null && (await kv().setNx(`totp-used:${admin.id}:${counter}`, "1", 120))) ok = true;
  } else if (input.recoveryCode) {
    const h = hmac("recovery", normRecovery(input.recoveryCode));
    if (admin.recoveryHashes.includes(h)) {
      await db.update(schema.admins).set({ recoveryHashes: admin.recoveryHashes.filter((x) => x !== h) }).where(eq(schema.admins.id, admin.id));
      await audit({ actorType: "admin", actorId: admin.id, action: "auth.recovery_code_used", ip: meta.ip });
      ok = true;
    }
  }
  if (!ok) {
    await audit({ actorType: "admin", actorId: admin.id, action: "auth.mfa_failed", ip: meta.ip });
    throw unauthorized("That code is not correct.");
  }
  await kv().del(`chal:${sha256(challenge)}`);
  return finishLogin(admin, meta);
}

/** First-time 2FA enrolment (when REQUIRE_ADMIN_MFA is on): returns a secret to scan. */
export async function adminMfaSetup(challenge: string) {
  const ch = await useChallenge(challenge, "enroll");
  const db = await getDb();
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, ch.adminId)).limit(1);
  if (!admin || admin.disabled) throw unauthorized();
  const secret = generateSecret();
  await kv().set(`mfa-pending:${admin.id}`, encrypt(secret), 600);
  return { secret, otpauthUrl: otpauthUrl(secret, admin.email) };
}

export async function adminMfaEnable(challenge: string, code: string, meta: Meta) {
  const ch = await useChallenge(challenge, "enroll");
  const db = await getDb();
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, ch.adminId)).limit(1);
  if (!admin || admin.disabled) throw unauthorized();
  const pending = await kv().get(`mfa-pending:${admin.id}`);
  if (!pending) throw badRequest("Setup expired. Start the 2FA setup again.");
  const secret = decrypt(pending);
  const counter = verifyTotp(secret, code.trim());
  if (counter === null) throw unauthorized("That code is not correct.");
  await kv().setNx(`totp-used:${admin.id}:${counter}`, "1", 120);

  const recoveryCodes = generateRecoveryCodes();
  await db.update(schema.admins).set({ mfaEnabled: true, mfaSecretEnc: encrypt(secret), recoveryHashes: recoveryCodes.map((c) => hmac("recovery", normRecovery(c))) }).where(eq(schema.admins.id, admin.id));
  await kv().del(`mfa-pending:${admin.id}`);
  await kv().del(`chal:${sha256(challenge)}`);
  await audit({ actorType: "admin", actorId: admin.id, action: "auth.mfa_enabled", ip: meta.ip });
  const done = await finishLogin({ ...admin, mfaEnabled: true }, meta);
  return { ...done, recoveryCodes }; // shown ONCE; only hashes are stored
}

export async function changeAdminPassword(adminId: string, sid: string, current: string, next: string, ip: string) {
  const db = await getDb();
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, adminId)).limit(1);
  if (!admin || !(await verifyPassword(admin.passwordHash, current))) throw unauthorized("Your current password is not correct.");
  assertStrongPassword(next, admin.email);
  if (await verifyPassword(admin.passwordHash, next)) throw badRequest("Choose a password you have not used just now.");
  await db.update(schema.admins).set({ passwordHash: await hashPassword(next), passwordChangedAt: new Date() }).where(eq(schema.admins.id, adminId));
  await revokeAllSessions("admin", adminId, sid); // every other device is signed out
  await audit({ actorType: "admin", actorId: adminId, action: "auth.password_changed", ip });
}

export async function createAdmin(input: { email: string; name: string; role: Role; password: string }, by: { id?: string; ip?: string }) {
  const email = input.email.trim().toLowerCase();
  assertStrongPassword(input.password, email);
  const db = await getDb();
  const [dup] = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.email, email)).limit(1);
  if (dup) throw conflict("An admin with that email already exists.");
  const [row] = await db.insert(schema.admins).values({ id: newId("adm"), email, name: input.name.trim(), role: input.role, passwordHash: await hashPassword(input.password) }).returning();
  await audit({ actorType: by.id ? "admin" : "system", actorId: by.id, action: "admin.create", entity: "admin", entityId: row.id, ip: by.ip, meta: { role: input.role } });
  return publicAdmin(row);
}

export async function adminCount() {
  const db = await getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.admins);
  return n;
}
