import { hash, verify } from "@node-rs/argon2";
import { badRequest } from "../errors";
import { hmac } from "./crypto";

// Argon2id (OWASP recommended) over an HMAC "pepper" of the password. The pepper lives in the app
// secret, not in the database, so a stolen database alone cannot be used to crack passwords offline.
const prep = (pw: string) => hmac("pepper", pw);
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const hashPassword = (pw: string) => hash(prep(pw), OPTS);

export async function verifyPassword(stored: string, pw: string): Promise<boolean> {
  try { return await verify(stored, prep(pw)); } catch { return false; }
}

let dummy: Promise<string> | undefined;
/** Burn the same time as a real check, so response time does not reveal whether an email exists. */
export async function fakeVerify(pw: string) {
  dummy ??= hashPassword("this-is-not-a-real-password-just-for-timing");
  await verifyPassword(await dummy, pw);
}

const COMMON = new Set(["password1234", "123456789012", "qwertyuiop12", "admin1234567", "letmein123456", "nunestbucket1", "bangladesh123"]);

/** Admin password rules: long beats complex. Throws a friendly 400. */
export function assertStrongPassword(pw: string, email?: string) {
  if (pw.length < 12) throw badRequest("Use at least 12 characters for the password.");
  if (pw.length > 128) throw badRequest("Password is too long (max 128).");
  if (COMMON.has(pw.toLowerCase())) throw badRequest("That password is too common.");
  if (email && pw.toLowerCase().includes(email.split("@")[0].toLowerCase()) && email.split("@")[0].length > 3) throw badRequest("Password must not contain your email name.");
  if (new Set(pw).size < 6) throw badRequest("Password is too repetitive.");
}
