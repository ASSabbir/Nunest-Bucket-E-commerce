import { defineConfig } from "drizzle-kit";

// Used only to GENERATE migrations from src/lib/db/schema.ts (npm run db:generate).
// Applying them is done by scripts/migrate.ts (npm run db:migrate).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgres://localhost/nunest" },
});
