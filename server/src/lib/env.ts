import { z } from "zod";

const flag = (dflt: boolean) =>
  z.enum(["true", "false"]).optional().transform((v) => (v === undefined ? dflt : v === "true"));
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = z.preprocess(blank, z.string().optional());

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters (run: npm run setup)"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),
  PUBLIC_API_URL: z.string().url().default("http://localhost:4000"),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  TRUST_PROXY: z.string().default("none"),
  REQUIRE_ADMIN_MFA: z.preprocess(blank, flag(true)),
  REQUIRE_CUSTOMER_LOGIN_FOR_ORDERS: z.preprocess(blank, flag(false)),
  ORDERS_PER_IP_PER_HOUR: z.preprocess(blank, z.coerce.number().int().min(1).max(1000).default(10)),
  MAX_OPEN_ORDERS_PER_PHONE: z.preprocess(blank, z.coerce.number().int().min(1).max(50).default(3)),
  SMS_PROVIDER: z.enum(["console", "bulksmsbd", "none"]).default("console"),
  BULKSMSBD_API_KEY: opt,
  BULKSMSBD_SENDER_ID: opt,
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_ENDPOINT: opt, S3_REGION: opt, S3_BUCKET: opt, S3_ACCESS_KEY_ID: opt, S3_SECRET_ACCESS_KEY: opt, S3_PUBLIC_URL: opt,
  ALLOW_SIMULATED_COURIERS: z.preprocess(blank, flag(true)),
});

export type Env = z.infer<typeof schema> & { isProd: boolean; origins: string[] };
let cached: Env | undefined;

/**
 * Validated settings. Called lazily (at request time) so `next build` works without secrets.
 * In production the app refuses to run with unsafe development shortcuts.
 */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment settings:\n${issues}\nFix your .env file (see .env.example).`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === "production";
  const origins = e.ALLOWED_ORIGINS.split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

  const problems: string[] = [];
  if (origins.some((o) => o === "*" || !/^https?:\/\/[^/*]+$/.test(o))) problems.push("ALLOWED_ORIGINS must be exact origins like https://shop.example.com (no wildcard, no path).");
  if (isProd) {
    if (!/^postgres(ql)?:\/\//.test(e.DATABASE_URL)) problems.push("DATABASE_URL must be a postgres:// connection string in production.");
    if (!/^rediss?:\/\//.test(e.REDIS_URL)) problems.push("REDIS_URL must be a redis:// or rediss:// connection string in production.");
    if (e.SMS_PROVIDER === "console") problems.push("SMS_PROVIDER=console is not allowed in production.");
    if (!e.PUBLIC_API_URL.startsWith("https://")) problems.push("PUBLIC_API_URL must be https in production.");
    if (origins.some((o) => !o.startsWith("https://"))) problems.push("ALLOWED_ORIGINS must all be https in production.");
    if (e.TRUST_PROXY === "none") problems.push("Set TRUST_PROXY (cloudflare or proxy:1) in production, otherwise rate limiting cannot see real client IPs.");
    if (!e.REQUIRE_ADMIN_MFA) problems.push("REQUIRE_ADMIN_MFA cannot be false in production: admin accounts must use 2FA.");
    if (e.COOKIE_SAMESITE === "none" && !origins.length) problems.push("COOKIE_SAMESITE=none needs ALLOWED_ORIGINS.");
  }
  if (e.STORAGE_DRIVER === "s3" && !(e.S3_BUCKET && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY && e.S3_PUBLIC_URL)) {
    problems.push("STORAGE_DRIVER=s3 needs S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and S3_PUBLIC_URL.");
  }
  if (e.SMS_PROVIDER === "bulksmsbd" && !(e.BULKSMSBD_API_KEY && e.BULKSMSBD_SENDER_ID)) {
    problems.push("SMS_PROVIDER=bulksmsbd needs BULKSMSBD_API_KEY and BULKSMSBD_SENDER_ID.");
  }
  if (problems.length) throw new Error(`Unsafe configuration:\n${problems.map((p) => `  - ${p}`).join("\n")}`);

  const simulate = process.env.ALLOW_SIMULATED_COURIERS ? e.ALLOW_SIMULATED_COURIERS : !isProd;
  cached = { ...e, ALLOW_SIMULATED_COURIERS: simulate, isProd, origins };
  return cached;
}
