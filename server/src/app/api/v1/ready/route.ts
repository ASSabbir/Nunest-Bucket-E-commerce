export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { unavailable } from "@/lib/errors";
import { route } from "@/lib/http/handler";
import { kv } from "@/lib/kv";
import { log } from "@/lib/log";

/** Readiness: can we reach the database and Redis? The log says which one failed. */
export const GET = route({}, async () => {
  let bad = false;
  try { await (await getDb()).execute(sql`select 1`); }
  catch (e) { bad = true; log.error("ready_database_failed", { err: (e as Error).message }); }
  try { if (!(await kv().ping())) throw new Error("no reply"); }
  catch (e) { bad = true; log.error("ready_redis_failed", { err: (e as Error).message }); }
  if (bad) throw unavailable();
  return { ok: true };
});