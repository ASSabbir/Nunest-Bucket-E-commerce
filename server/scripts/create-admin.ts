import "./_env";
import { createInterface } from "node:readline/promises";
import { randomBytes } from "node:crypto";
import { createAdmin } from "@/services/admin-auth";

// Usage: npm run admin:create            (asks questions)
//        ADMIN_EMAIL=.. ADMIN_PASSWORD=.. npm run admin:create
// Creates an OWNER account. There is no default admin and no default password anywhere in this project.
async function ask(q: string) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = await rl.question(q); rl.close(); return a.trim();
}

async function main() {
  const email = process.env.ADMIN_EMAIL || (await ask("Admin email: "));
  const name = process.env.ADMIN_NAME || (await ask("Admin name: ")) || "Owner";
  let password = process.env.ADMIN_PASSWORD;
  let generated = false;
  if (!password) {
    const typed = await ask("Password (min 12 chars, leave empty to generate a strong one): ");
    password = typed || randomBytes(18).toString("base64url");
    generated = !typed;
  }
  const a = await createAdmin({ email, name, role: "owner", password }, {});
  console.log(`\nOwner account created: ${a.email}`);
  if (generated) console.log(`Generated password (shown once, save it now): ${password}`);
  console.log("At first sign-in you will be asked to set up an authenticator app (2FA).");
  process.exit(0);
}
main().catch((e) => { console.error("Could not create admin:", e instanceof Error ? e.message : e); process.exit(1); });
