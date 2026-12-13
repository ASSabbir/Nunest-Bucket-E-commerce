import { and, eq, ne, sql } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import type { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "../db";
import { env } from "../env";
import { unauthorized } from "../errors";
import { kv } from "../kv";
import { deriveKey, hmac, randomToken, safeEqual } from "./crypto";

export type Subject = "admin" | "customer";

// Short-lived access token (JWT) + long-lived refresh token (random, stored only as a hash, rotated on every use).
// Replaying an old refresh token revokes the whole session (theft detection).
const CFG = {
  admin:    { access: 10 * 60, idle: 8 * 3600,      abs: 12 * 3600,      at: "nb_admin_at", rt: "nb_admin_rt" },
  customer: { access: 15 * 60, idle: 14 * 86400,    abs: 60 * 86400,     at: "nb_at",       rt: "nb_rt" },
} as const;

const cookieName = (n: string) => (env().isProd ? `__Host-${n}` : n);
const ISS = "nunest-api";

export interface Tokens { access: string; refresh: string | null }
export interface Meta { ip: string; ua: string }
export interface AuthInfo { sid: string; sub: string }

async function signAccess(subject: Subject, sub: string, sid: string): Promise<string> {
  return new SignJWT({ sid, typ: subject })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub).setIssuer(ISS).setAudience(`nunest-${subject}`)
    .setIssuedAt().setExpirationTime(`${CFG[subject].access}s`)
    .sign(deriveKey("jwt"));
}

export async function createSession(subject: Subject, subjectId: string, meta: Meta): Promise<Tokens> {
  const db = await getDb();
  const c = CFG[subject];
  const sid = randomToken(16), secret = randomToken(32);
  const now = Date.now();
  await db.insert(schema.sessions).values({
    id: sid, subjectType: subject, subjectId, refreshHash: hmac("refresh", secret),
    idleExpiresAt: new Date(now + c.idle * 1000), expiresAt: new Date(now + c.abs * 1000),
    ip: meta.ip.slice(0, 64), userAgent: meta.ua.slice(0, 300),
  });
  return { access: await signAccess(subject, subjectId, sid), refresh: `${sid}.${secret}` };
}

export function setAuthCookies(res: NextResponse, subject: Subject, t: Tokens) {
  const c = CFG[subject];
  const e = env();
  const base = { httpOnly: true, secure: e.isProd || e.COOKIE_SAMESITE === "none", sameSite: e.COOKIE_SAMESITE, path: "/" } as const;
  res.cookies.set(cookieName(c.at), t.access, { ...base, maxAge: c.access });
  if (t.refresh) res.cookies.set(cookieName(c.rt), t.refresh, { ...base, maxAge: c.abs });
}

export function clearAuthCookies(res: NextResponse, subject: Subject) {
  const c = CFG[subject];
  const e = env();
  const base = { httpOnly: true, secure: e.isProd || e.COOKIE_SAMESITE === "none", sameSite: e.COOKIE_SAMESITE, path: "/", maxAge: 0 } as const;
  res.cookies.set(cookieName(c.at), "", base);
  res.cookies.set(cookieName(c.rt), "", base);
}

/** Verify the access cookie. Returns null when missing, invalid, expired or revoked. */
export async function authenticate(req: NextRequest, subject: Subject): Promise<AuthInfo | null> {
  const token = req.cookies.get(cookieName(CFG[subject].at))?.value;
  if (!token) return null;
  let payload;
  try {
    ({ payload } = await jwtVerify(token, deriveKey("jwt"), { issuer: ISS, audience: `nunest-${subject}`, algorithms: ["HS256"] }));
  } catch { return null; }
  const sid = payload.sid, sub = payload.sub;
  if (typeof sid !== "string" || typeof sub !== "string" || payload.typ !== subject) return null;
  try {
    if (await kv().get(`revoked:${sid}`)) return null;
  } catch {
    if (subject === "admin") return null; // admin: fail closed when the revocation list is unreachable
  }
  return { sid, sub };
}

/** Exchange the refresh cookie for a new access token (and a rotated refresh token). */
export async function rotateSession(req: NextRequest, subject: Subject, meta: Meta): Promise<{ tokens: Tokens; subjectId: string }> {
  const raw = req.cookies.get(cookieName(CFG[subject].rt))?.value ?? "";
  const [sid, secret] = raw.split(".");
  if (!sid || !secret || sid.length > 64 || secret.length > 128) throw unauthorized("Session expired. Please sign in again.");

  const db = await getDb();
  const [s] = await db.select().from(schema.sessions).where(and(eq(schema.sessions.id, sid), eq(schema.sessions.subjectType, subject))).limit(1);
  const now = new Date();
  if (!s || s.revokedAt || s.expiresAt <= now || s.idleExpiresAt <= now) throw unauthorized("Session expired. Please sign in again.");

  // The account must still exist and be enabled.
  const active = subject === "admin"
    ? (await db.select({ d: schema.admins.disabled }).from(schema.admins).where(eq(schema.admins.id, s.subjectId)).limit(1))[0]
    : (await db.select({ d: schema.customers.disabled }).from(schema.customers).where(eq(schema.customers.id, s.subjectId)).limit(1))[0];
  if (!active || active.d) { await revokeSession(sid); throw unauthorized("Session expired. Please sign in again."); }

  const given = hmac("refresh", secret);
  const c = CFG[subject];

  if (safeEqual(given, s.refreshHash)) {
    const next = randomToken(32);
    const updated = await db.update(schema.sessions).set({
      refreshHash: hmac("refresh", next), prevRefreshHash: given, rotatedAt: now, lastUsedAt: now,
      idleExpiresAt: new Date(Math.min(now.getTime() + c.idle * 1000, s.expiresAt.getTime())),
      ip: meta.ip.slice(0, 64), userAgent: meta.ua.slice(0, 300),
    }).where(and(eq(schema.sessions.id, sid), eq(schema.sessions.refreshHash, given))).returning({ id: schema.sessions.id });
    if (updated.length) return { tokens: { access: await signAccess(subject, s.subjectId, sid), refresh: `${sid}.${next}` }, subjectId: s.subjectId };
  }
  // Two requests raced with the same just-rotated token: the other one already holds the new refresh cookie.
  if (s.prevRefreshHash && s.rotatedAt && now.getTime() - s.rotatedAt.getTime() < 5_000 && safeEqual(given, s.prevRefreshHash)) {
    return { tokens: { access: await signAccess(subject, s.subjectId, sid), refresh: null }, subjectId: s.subjectId };
  }
  // An old, already-used refresh token came back: assume it was stolen and kill the session.
  await revokeSession(sid);
  throw unauthorized("Session expired. Please sign in again.");
}

export async function revokeSession(sid: string) {
  const db = await getDb();
  await db.update(schema.sessions).set({ revokedAt: new Date() }).where(eq(schema.sessions.id, sid));
  try { await kv().set(`revoked:${sid}`, "1", 20 * 60); } catch { /* DB row is the source of truth */ }
}

/** Sign a person out everywhere (optionally keeping the current session). */
export async function revokeAllSessions(subject: Subject, subjectId: string, exceptSid?: string) {
  const db = await getDb();
  const cond = and(eq(schema.sessions.subjectType, subject), eq(schema.sessions.subjectId, subjectId), sql`${schema.sessions.revokedAt} is null`, exceptSid ? ne(schema.sessions.id, exceptSid) : undefined);
  const rows = await db.update(schema.sessions).set({ revokedAt: new Date() }).where(cond).returning({ id: schema.sessions.id });
  await Promise.all(rows.map((r) => kv().set(`revoked:${r.id}`, "1", 20 * 60).catch(() => {})));
}

/** Revoke whichever session this browser holds (access or refresh cookie), then the caller clears cookies. */
export async function logoutRequest(req: NextRequest, subject: Subject) {
  const a = await authenticate(req, subject);
  const raw = req.cookies.get(cookieName(CFG[subject].rt))?.value ?? "";
  const sid = a?.sid ?? raw.split(".")[0];
  if (sid && sid.length <= 64) await revokeSession(sid);
}
