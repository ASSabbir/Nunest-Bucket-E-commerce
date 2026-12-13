import "./_env";
import Redis from "ioredis";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

(async () => {
  try { await (await getDb()).execute(sql`select 1`); console.log("Database: OK"); }
  catch (e: any) { console.log("Database: FAILED -", e.message, e.cause?.message ?? ""); }

  const url = process.env.REDIS_URL ?? "";
  try {
    const u = new URL(url);
    console.log(`Redis setting: scheme=${u.protocol.replace(":", "")}  host=${u.hostname}  port=${u.port || "(none)"}  user=${u.username || "(none)"}  password=${u.password ? "(set, " + u.password.length + " chars)" : "(MISSING)"}`);
  } catch { console.log("Redis setting is not a valid URL. Check the REDIS_URL line in .env."); }

  const r = new Redis(url, { maxRetriesPerRequest: 0, retryStrategy: () => null, connectTimeout: 8000, lazyConnect: true });
  r.on("error", (e: any) => console.log("Redis error detail:", e.code ?? "", e.message));
  try { await r.connect(); console.log("Redis ping:", await r.ping()); console.log("Redis:    OK"); }
  catch (e: any) { console.log("Redis:    FAILED -", e.code ?? "", e.message); }
  r.disconnect();
  process.exit(0);
})();