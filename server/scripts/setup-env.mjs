// Creates .env from .env.example with a freshly generated APP_SECRET (only if .env is missing or has no secret).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const quiet = process.argv.includes("--quiet");
const say = (m) => { if (!quiet) console.log(m); };

if (!existsSync(".env")) {
  writeFileSync(".env", readFileSync(".env.example", "utf8"));
  say("Created .env from .env.example");
}
let env = readFileSync(".env", "utf8");
if (!/^APP_SECRET=.{32,}/m.test(env)) {
  const secret = randomBytes(48).toString("base64url");
  env = /^APP_SECRET=.*$/m.test(env) ? env.replace(/^APP_SECRET=.*$/m, `APP_SECRET=${secret}`) : env + `\nAPP_SECRET=${secret}\n`;
  writeFileSync(".env", env);
  say("Generated a new APP_SECRET in .env (keep it secret, back it up).");
}
say("Environment is ready. Edit .env to add your DATABASE_URL and REDIS_URL.");
