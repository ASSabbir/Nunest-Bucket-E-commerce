import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../env";

const keys = new Map<string, Buffer>();

/** Derive an independent 32-byte key for one purpose from APP_SECRET (HKDF-SHA256). */
export function deriveKey(purpose: string): Buffer {
  let k = keys.get(purpose);
  if (!k) {
    k = Buffer.from(hkdfSync("sha256", Buffer.from(env().APP_SECRET), Buffer.from("nunest-bucket/v1"), Buffer.from(purpose), 32));
    keys.set(purpose, k);
  }
  return k;
}

export const hmac = (purpose: string, data: string) => createHmac("sha256", deriveKey(purpose)).update(data).digest("hex");
export const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const randomDigits = (n: number) => Array.from({ length: n }, () => randomInt(0, 10)).join("");

/** AES-256-GCM. Output: v1.<iv>.<tag>.<ciphertext> (all base64url). */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", deriveKey("encryption"), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

export function decrypt(payload: string): string {
  const [v, iv, tag, ct] = payload.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("Bad ciphertext");
  const d = createDecipheriv("aes-256-gcm", deriveKey("encryption"), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
}

/** Prefixed unguessable id, e.g. ord-3f2a9c... */
export const newId = (prefix: string) => `${prefix}-${randomBytes(12).toString("hex")}`;
