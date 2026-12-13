import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { environment: "node", include: ["tests/**/*.test.ts"], env: { APP_SECRET: "unit-test-secret-unit-test-secret-1234", DATABASE_URL: "pglite://./.data/unit", REDIS_URL: "memory://" } },
});
