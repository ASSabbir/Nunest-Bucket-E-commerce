import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { mkdirSync } from "node:fs";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };

const g = globalThis as unknown as { __nbDb?: Promise<DB> };

async function create(): Promise<DB> {
  const url = env().DATABASE_URL;
  if (url.startsWith("pglite://")) {
    // Development convenience only (env() refuses this in production): an embedded Postgres, no install needed.
    const { PGlite } = await import(/* webpackIgnore: true */ "@electric-sql/pglite" as string);
    const { drizzle } = await import(/* webpackIgnore: true */ "drizzle-orm/pglite" as string);
    const dir = url.slice("pglite://".length) || "./.data/pglite";
    mkdirSync(dir, { recursive: true });
    return drizzle(new PGlite(dir), { schema }) as unknown as DB;
  }
  // PgBouncer "transaction" poolers (Supabase port 6543) do not support prepared statements.
  const pooled = /:6543\//.test(url) || url.includes("pgbouncer=true");
  const client = postgres(url, {
    prepare: !pooled,
    // Serverless hosts start many copies of the app: keep each copy's pool small (set DB_POOL_MAX, e.g. 3).
    max: Number(process.env.DB_POOL_MAX) || 10, idle_timeout: 20, connect_timeout: 10,
    // Server-side guard: no single query may run longer than 15s (poolers in transaction mode reject this setting).
    ...(pooled ? {} : { connection: { statement_timeout: 15000 } }),
    onnotice: () => {},
  });
  return drizzlePg(client, { schema }) as unknown as DB;
}

/** Shared database handle (one pool per process). */
export const getDb = (): Promise<DB> => (g.__nbDb ??= create());

/** Rows from db.execute() differ between drivers: normalise. */
export const rowsOf = <T>(res: unknown): T[] =>
  (Array.isArray(res) ? res : (res as { rows?: T[] }).rows ?? []) as T[];