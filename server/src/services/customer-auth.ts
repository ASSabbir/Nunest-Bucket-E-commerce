import { eq } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { getDb, schema } from "@/lib/db";
import { cleanText } from "@/lib/domain/sanitize";
import { badRequest, HttpError, tooMany, unauthorized } from "@/lib/errors";
import { sendSms } from "@/lib/integrations/sms";
import { kv } from "@/lib/kv";
import { log, maskPhone } from "@/lib/log";
import { hmac, newId, randomDigits, safeEqual } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/ratelimit";
import { createSession, type Meta } from "@/lib/security/session";
import { toCustomer } from "@/lib/serialize";

const OTP_TTL = 300, COOLDOWN = 60, MAX_TRIES = 5;

/** Send a 6-digit login code. Always answers the same way, whether or not the number has an account. */
export async function requestOtp(phone: string, meta: Meta) {
  await rateLimit("otp-phone", phone, 5, 3600, true);
  if (!(await kv().setNx(`otp-cd:${phone}`, "1", COOLDOWN))) throw tooMany(await kv().ttl(`otp-cd:${phone}`), "Please wait a minute before asking for another code.");

  const code = randomDigits(6);
  await kv().set(`otp:${phone}`, hmac("otp", `${phone}:${code}`), OTP_TTL);
  await kv().del(`otp-try:${phone}`);
  try {
    await sendSms(phone, `Your Nunest Bucket code is ${code}. It expires in 5 minutes. Do not share it with anyone.`);
  } catch (e) {
    await kv().del(`otp:${phone}`); await kv().del(`otp-cd:${phone}`);
    log.error("otp_send_failed", { to: maskPhone(phone), err: (e as Error).message });
    throw new HttpError(502, "sms_failed", "We couldn't send the code right now. Please try again shortly.");
  }
  return { sent: true, resendAfterSec: COOLDOWN, expiresInSec: OTP_TTL };
}

/** Check the code, then sign in (creating the account the first time). */
export async function verifyOtp(phone: string, code: string, name: string | undefined, meta: Meta) {
  const tries = await kv().incr(`otp-try:${phone}`, OTP_TTL);
  if (tries > MAX_TRIES) { await kv().del(`otp:${phone}`); throw tooMany(OTP_TTL, "Too many wrong codes. Ask for a new one."); }
  const stored = await kv().get(`otp:${phone}`);
  const given = hmac("otp", `${phone}:${code}`);
  if (!stored || !safeEqual(stored, given)) throw unauthorized("That code is wrong or has expired.");
  // Claim the code atomically so two simultaneous requests cannot both use it.
  if (!(await kv().getDel(`otp:${phone}`))) throw unauthorized("That code is wrong or has expired.");
  await kv().del(`otp-try:${phone}`);

  const db = await getDb();
  let [c] = await db.select().from(schema.customers).where(eq(schema.customers.phone, phone)).limit(1);
  if (c?.disabled) throw unauthorized("This account is disabled. Please contact us.");
  if (!c) {
    [c] = await db.insert(schema.customers).values({ id: newId("cus"), name: cleanText(name || "Customer", 100), phone, phoneVerifiedAt: new Date(), lastLoginAt: new Date() }).onConflictDoNothing().returning();
    if (!c) [c] = await db.select().from(schema.customers).where(eq(schema.customers.phone, phone)).limit(1);
    await audit({ actorType: "customer", actorId: c.id, action: "customer.register", ip: meta.ip });
  } else {
    await db.update(schema.customers).set({ phoneVerifiedAt: c.phoneVerifiedAt ?? new Date(), lastLoginAt: new Date() }).where(eq(schema.customers.id, c.id));
  }
  const tokens = await createSession("customer", c.id, meta);
  return { tokens, customer: toCustomer(c) };
}

export async function getMe(id: string) {
  const db = await getDb();
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, id)).limit(1);
  if (!c || c.disabled) throw unauthorized();
  return c;
}

export async function updateMe(id: string, patch: { name?: string; email?: string | null }) {
  const db = await getDb();
  const [c] = await db.update(schema.customers).set({ ...(patch.name ? { name: cleanText(patch.name, 100) } : {}), ...(patch.email !== undefined ? { email: patch.email } : {}) }).where(eq(schema.customers.id, id)).returning();
  return toCustomer(c);
}

export async function addAddress(id: string, address: typeof schema.customers.$inferSelect["addresses"][number]) {
  const c = await getMe(id);
  if (c.addresses.length >= 10) throw badRequest("You can save up to 10 addresses.");
  const db = await getDb();
  const [row] = await db.update(schema.customers).set({ addresses: [...c.addresses, address] }).where(eq(schema.customers.id, id)).returning();
  return toCustomer(row);
}

export async function removeAddress(id: string, index: number) {
  const c = await getMe(id);
  if (!Number.isInteger(index) || index < 0 || index >= c.addresses.length) throw badRequest("Address not found.");
  const db = await getDb();
  const [row] = await db.update(schema.customers).set({ addresses: c.addresses.filter((_, i) => i !== index) }).where(eq(schema.customers.id, id)).returning();
  return toCustomer(row);
}