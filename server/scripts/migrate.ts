import "./_env";
import { sql } from "drizzle-orm";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db";

// Applies every SQL file in ./drizzle that has not run yet. Safe to run on every deploy.
async function main() {
  const url = env().DATABASE_URL;
  const db = await getDb();
  if (url.startsWith("pglite://")) {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(db as never, { migrationsFolder: "./drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db as never, { migrationsFolder: "./drizzle" });
  }
  // Lock the tables so Supabase's public web API (and its public key) can see nothing.
  // Our server connects as the table owner, which is not affected. Safe to repeat.
  await db.execute(sql.raw(`
    DO $$
    DECLARE t record; r text;
    BEGIN
      FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
      END LOOP;
      FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
          EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
          EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
          EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
        END IF;
      END LOOP;
    END $$;`));
  console.log("Database is up to date and locked down.");
  process.exit(0);
}
main().catch((e) => { console.error("Migration failed:", e instanceof Error ? e.message : e); process.exit(1); });