/**
 * End-to-end check of the running API (security and shop rules).
 *   Terminal 1:  REQUIRE_ADMIN_MFA=true npm run dev      (fresh start: rate limits live in memory)
 *   Terminal 2:  E2E_LOG=/path/to/server.log E2E_ADMIN_EMAIL=.. E2E_ADMIN_PASSWORD=.. npm run test:e2e
 * Uses the demo catalogue. Run against a DEVELOPMENT database only: it places test orders.
 */
import "./_env";
import { readFileSync } from "node:fs";
import { base32Decode, hotp } from "@/lib/security/totp";

const BASE = process.env.E2E_BASE ?? "http://localhost:4000/api/v1";
const ORIGIN = "http://localhost:3000";
const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "owner@test.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Correct-Horse-Battery-9";
let passed = 0, failed = 0;

function ok(name: string, cond: boolean, extra?: unknown) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}`, extra ?? ""); }
}

class Client {
  jar = new Map<string, string>();
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}, raw?: BodyInit) {
    const h: Record<string, string> = { Origin: ORIGIN, ...headers };
    if (body !== undefined) h["Content-Type"] = "application/json";
    if (this.jar.size) h.Cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(BASE + path, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = c.split(";"); const i = pair.indexOf("="); const k = pair.slice(0, i), v = pair.slice(i + 1);
      if (!v || attrs.some((a) => /max-age=0/i.test(a))) this.jar.delete(k); else this.jar.set(k, v);
    }
    const text = await res.text(); let data: any = text; try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, headers: res.headers, setCookie: res.headers.getSetCookie?.() ?? [] };
  }
}

const address = { divisionId: "dhaka", districtId: "dhaka", upazilaId: "dhanmondi", area: "Road 5", fullAddress: "House 12, Road 5, Dhanmondi" };
const phones = ["01711000001", "01711000002", "01711000003", "01711000004", "01711000005", "01711000006", "01711000007", "01711000008"];
const lineP3 = { productId: "prod-003", quantity: 2, selectedVariants: { Size: "S", Colour: "Black" } };
const mkOrder = (phone: string, extra: object = {}) => ({ customer: { fullName: "Test Buyer", phone, email: "t@example.com" }, address, items: [lineP3], ...extra });

async function main() {
  const anon = new Client(), admin = new Client();

  console.log("Public API");
  ok("health", (await anon.call("GET", "/health")).status === 200);
  const prods = await anon.call("GET", "/products");
  ok("products: only active, 12 demo items", prods.status === 200 && prods.data.length === 12 && prods.data.every((p: any) => p.status === "active"));
  ok("products have no internal fields", !("passwordHash" in prods.data[0]));
  ok("security headers present", (await anon.call("GET", "/health")).headers.get("x-content-type-options") === "nosniff");
  ok("quote Dhanmondi = inside Dhaka 70", (await anon.call("GET", "/delivery/quote?districtId=dhaka&upazilaId=dhanmondi")).data.fee === 70);
  ok("admin route without login = 401", (await anon.call("GET", "/admin/orders")).status === 401);
  ok("admin products without login = 401", (await anon.call("GET", "/admin/products")).status === 401);

  console.log("CORS / CSRF");
  const evil = await fetch(BASE + "/orders/track", { method: "POST", headers: { Origin: "https://evil.example", "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber: "NB-X", phone: "01711000001" }) });
  ok("POST from a foreign origin is refused (403)", evil.status === 403);
  const pre = await fetch(BASE + "/orders", { method: "OPTIONS", headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" } });
  ok("CORS preflight from foreign origin refused", pre.status === 403 && !pre.headers.get("access-control-allow-origin"));
  const pre2 = await fetch(BASE + "/orders", { method: "OPTIONS", headers: { Origin: ORIGIN, "Access-Control-Request-Method": "POST" } });
  ok("CORS preflight from storefront allowed with credentials", pre2.status === 204 && pre2.headers.get("access-control-allow-credentials") === "true");
  ok("form-style body rejected (415)", (await anon.call("POST", "/newsletter", undefined, { "Content-Type": "text/plain" }, "email=a@b.co")).status === 415);

  console.log("Admin sign-in + 2FA");
  const bad = await admin.call("POST", "/admin/auth/login", { email: EMAIL, password: "wrong-password-123" });
  ok("wrong password: generic 401", bad.status === 401 && /Incorrect email or password/.test(bad.data.message));
  const unknown = await admin.call("POST", "/admin/auth/login", { email: "nobody@test.local", password: "wrong-password-123" });
  ok("unknown email: identical message (no user enumeration)", unknown.status === 401 && unknown.data.message === bad.data.message);
  const l1 = await admin.call("POST", "/admin/auth/login", { email: EMAIL, password: PASSWORD });
  ok("correct password → 2FA enrolment required, no session yet", l1.status === 200 && l1.data.step === "mfa_setup" && admin.jar.size === 0, l1.data);
  const setup = await admin.call("POST", "/admin/auth/mfa/setup", { challenge: l1.data.challenge });
  ok("2FA secret issued", setup.status === 200 && /^[A-Z2-7]{32}$/.test(setup.data.secret));
  const secret = base32Decode(setup.data.secret);
  const wrong = await admin.call("POST", "/admin/auth/mfa/enable", { challenge: l1.data.challenge, code: "000000" });
  ok("wrong 2FA code refused", wrong.status === 401);
  const code = hotp(secret, Math.floor(Date.now() / 30000));
  const en = await admin.call("POST", "/admin/auth/mfa/enable", { challenge: l1.data.challenge, code });
  ok("2FA enabled, signed in, 10 recovery codes", en.status === 200 && en.data.recoveryCodes?.length === 10 && admin.jar.size >= 2, en.data);
  const cookies = en.setCookie.join(" | ");
  ok("cookies are HttpOnly + SameSite", /HttpOnly/i.test(cookies) && /SameSite=lax/i.test(cookies));
  ok("access token not readable in JSON body", !JSON.stringify(en.data).includes("eyJ"));
  ok("/admin/auth/me works", (await admin.call("GET", "/admin/auth/me")).data.email === EMAIL);
  const recovery: string = en.data.recoveryCodes[0];

  const admin2 = new Client();
  const l2 = await admin2.call("POST", "/admin/auth/login", { email: EMAIL, password: PASSWORD });
  ok("second login asks for 2FA code", l2.data.step === "mfa" && admin2.jar.size === 0);
  const replay = await admin2.call("POST", "/admin/auth/mfa/verify", { challenge: l2.data.challenge, code });
  ok("already-used 2FA code cannot be replayed", replay.status === 401);
  const rc = await admin2.call("POST", "/admin/auth/mfa/verify", { challenge: l2.data.challenge, recoveryCode: recovery });
  ok("recovery code signs in", rc.status === 200 && admin2.jar.size >= 2);
  const l3 = await new Client().call("POST", "/admin/auth/login", { email: EMAIL, password: PASSWORD });
  const rc2 = await new Client().call("POST", "/admin/auth/mfa/verify", { challenge: l3.data.challenge, recoveryCode: recovery });
  ok("recovery code works only once", rc2.status === 401);

  console.log("Orders: server decides every price");
  const before = (await admin.call("GET", "/admin/products")).data.find((p: any) => p.id === "prod-003").stock;
  const o1 = await anon.call("POST", "/orders", { ...mkOrder(phones[0]), total: 1, subtotal: 1, deliveryFee: 0, items: [{ ...lineP3, unitPrice: 1, price: 1 }] }, { "Idempotency-Key": "idem-key-0123456789abcdef" });
  ok("order placed", o1.status === 200 && /^NB-\d{8}-\d{4}$/.test(o1.data.orderNumber), o1.data);
  ok("tampered price/total ignored: 2 × 390 + 70 = 850", o1.data.subtotal === 780 && o1.data.total === 850 && o1.data.deliveryFee === 70, o1.data);
  const o1b = await anon.call("POST", "/orders", mkOrder(phones[0]), { "Idempotency-Key": "idem-key-0123456789abcdef" });
  ok("same Idempotency-Key returns the same order (no duplicate)", o1b.data.id === o1.data.id);
  const after = (await admin.call("GET", "/admin/products")).data.find((p: any) => p.id === "prod-003").stock;
  ok("stock reduced by exactly 2", before - after === 2, { before, after });
  ok("invalid option (size XXL) rejected", (await anon.call("POST", "/orders", mkOrder(phones[1], { items: [{ ...lineP3, selectedVariants: { Size: "XXL", Colour: "Black" } }] }))).status === 400);
  ok("fake district rejected", (await anon.call("POST", "/orders", mkOrder(phones[1], { address: { ...address, upazilaId: "nowhere" } }))).status === 400);
  ok("bad phone rejected", (await anon.call("POST", "/orders", mkOrder("12345"))).status === 400);
  const oc = await anon.call("POST", "/orders", mkOrder(phones[1], { couponCode: "welcome10" }));
  ok("coupon WELCOME10 applied server-side: 780 − 78 + 70 = 772", oc.status === 200 && oc.data.couponDiscount === 78 && oc.data.total === 772, oc.data);
  ok("expired coupon refused", (await anon.call("POST", "/coupons/validate", { code: "OLD20", items: [{ productId: "prod-003", quantity: 1 }] })).status === 400);
  ok("coupon preview matches", (await anon.call("POST", "/coupons/validate", { code: "SAVE100", items: [{ productId: "prod-003", quantity: 3 }] })).data.discount === 100);
  const fd = await anon.call("POST", "/orders", mkOrder(phones[2], { items: [{ productId: "prod-001", quantity: 1, selectedVariants: { Size: "Free Size", Colour: "Black" } }] }));
  ok("free-delivery campaign applied (299, fee waived)", fd.data.total === 299 && fd.data.freeDeliveryDiscount === 70, fd.data);

  console.log("Overselling is impossible");
  const prod = (await admin.call("GET", "/admin/products")).data.find((p: any) => p.id === "prod-004");
  await admin.call("PUT", "/admin/products/prod-004", { ...prod, stock: 2 });
  const race = await Promise.all([3, 4, 5, 6, 7].map((i) => anon.call("POST", "/orders", mkOrder(phones[i], { items: [{ productId: "prod-004", quantity: 1, selectedVariants: { Size: "M", Colour: "Brown" } }] }))));
  const won = race.filter((r) => r.status === 200).length, lost = race.filter((r) => r.status === 409).length;
  ok("5 simultaneous buyers, 2 in stock → exactly 2 succeed, 3 told 'not enough stock'", won === 2 && lost === 3, race.map((r) => r.status));
  ok("stock never negative", (await admin.call("GET", "/admin/products")).data.find((p: any) => p.id === "prod-004").stock === 0);
  await admin.call("PUT", "/admin/products/prod-004", { ...prod, stock: prod.stock });

  console.log("Tracking");
  ok("track with right phone", (await anon.call("POST", "/orders/track", { orderNumber: o1.data.orderNumber, phone: phones[0] })).data.id === o1.data.id);
  const tr = await anon.call("POST", "/orders/track", { orderNumber: o1.data.orderNumber, phone: "01799999999" });
  ok("wrong phone: generic 404", tr.status === 404);
  const trc = await anon.call("POST", "/orders/track", { orderNumber: o1.data.orderNumber, phone: phones[0] });
  ok("customer view hides staff notes", Array.isArray(trc.data.notes) && trc.data.notes.length === 0);

  console.log("Admin order handling");
  const st = (id: string, status: string) => admin.call("POST", `/admin/orders/${id}/status`, { status });
  ok("cannot skip steps (placed → shipped = 409)", (await st(o1.data.id, "shipped")).status === 409);
  ok("confirm", (await st(o1.data.id, "order_confirmed")).data.status === "order_confirmed");
  ok("note added", (await admin.call("POST", `/admin/orders/${o1.data.id}/notes`, { note: "Called customer" })).data.notes.length === 1);
  const cs = (await admin.call("GET", "/admin/coupons")).data.find((c: any) => c.code === "WELCOME10").usedCount;
  ok("coupon use counted once", cs === 1, cs);
  const canc = await st(oc.data.id, "cancelled");
  ok("cancel works", canc.data.status === "cancelled");
  ok("cancel restores coupon use", (await admin.call("GET", "/admin/coupons")).data.find((c: any) => c.code === "WELCOME10").usedCount === 0);
  ok("cancelled order cannot be revived", (await st(oc.data.id, "order_confirmed")).status === 409);
  const book = await admin.call("POST", "/admin/couriers/parcels", { orderId: o1.data.id, provider: "steadfast" });
  ok("simulated parcel booked, order → ready_for_shipment", book.status === 200 && (await admin.call("GET", `/admin/orders/${o1.data.id}`)).data.status === "ready_for_shipment", book.data);
  ok("second parcel for same order refused", (await admin.call("POST", "/admin/couriers/parcels", { orderId: o1.data.id, provider: "pathao" })).status === 409);
  await admin.call("POST", `/admin/couriers/parcels/${book.data.id}/advance`);
  ok("parcel advance moves the order to shipped", (await admin.call("GET", `/admin/orders/${o1.data.id}`)).data.status === "shipped");
  ok("orders list + total header", (await admin.call("GET", "/admin/orders?limit=2")).headers.get("x-total-count") !== null);
  ok("analytics works", (await admin.call("GET", "/admin/analytics?days=30")).data.orders >= 1);

  console.log("Catalogue safety");
  const np = { id: "prod-e2e1", name: "E2E Item", categoryId: "cat-001", description: "<p>Nice</p><script>alert(1)</script><img src=x onerror=alert(1)>", price: 100, stock: 5, images: ["art:sock:#171717:#E9E3D7"], status: "active" };
  const created = await admin.call("PUT", "/admin/products/prod-e2e1", np);
  ok("product created", created.status === 200 && created.data.slug === "e2e-item", created.data);
  ok("script/handlers stripped from description", !/script|onerror/i.test(created.data.description) && created.data.description.includes("Nice"));
  ok("javascript: image rejected", (await admin.call("PUT", "/admin/products/prod-e2e1", { ...np, images: ["javascript:alert(1)"] })).status === 400);
  ok("sale price above price rejected", (await admin.call("PUT", "/admin/products/prod-e2e1", { ...np, salePrice: 500 })).status === 400);
  ok("id mismatch rejected", (await admin.call("PUT", "/admin/products/prod-other", np)).status === 400);
  ok("category with products cannot be deleted", (await admin.call("DELETE", "/admin/categories/cat-001")).status === 409);
  ok("product deleted", (await admin.call("DELETE", "/admin/products/prod-e2e1")).status === 200);

  console.log("Uploads");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  const fd1 = new FormData(); fd1.append("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "a.png");
  const up = await fetch(BASE + "/admin/upload", { method: "POST", headers: { Origin: ORIGIN, Cookie: [...admin.jar].map(([k, v]) => `${k}=${v}`).join("; ") }, body: fd1 });
  const upj: any = await up.json();
  ok("real PNG accepted", up.status === 200 && /\/uploads\/[a-f0-9]{32}\.png$/.test(upj.url), upj);
  const got = await fetch(upj.url);
  ok("uploaded file served with nosniff + image type", got.status === 200 && got.headers.get("content-type") === "image/png" && got.headers.get("x-content-type-options") === "nosniff");
  const fd2 = new FormData(); fd2.append("file", new Blob(["<?php echo 1; ?>"], { type: "image/png" }), "evil.png");
  const up2 = await fetch(BASE + "/admin/upload", { method: "POST", headers: { Origin: ORIGIN, Cookie: [...admin.jar].map(([k, v]) => `${k}=${v}`).join("; ") }, body: fd2 });
  ok("fake image (script renamed .png) refused", up2.status === 400);
  const trav = (await fetch(upj.url.replace(/[a-f0-9]{32}\.png/, "..%2F..%2F.env"))).status;
  ok("path traversal in upload URL refused", trav === 400 || trav === 404, trav);

  console.log("Customer OTP login");
  const cust = new Client();
  const lastCode = () => { const lines = readFileSync(process.env.E2E_LOG ?? "/tmp/server.log", "utf8").split("\n").filter((l) => l.includes("sms_console")); return /code is (\d{6})/.exec(JSON.parse(lines[lines.length - 1]).message)![1]; };
  const phone = "01811222333";
  ok("OTP requested", (await cust.call("POST", "/auth/otp/request", { phone })).data.sent === true);
  ok("OTP resend blocked by cooldown (429)", (await cust.call("POST", "/auth/otp/request", { phone })).status === 429);
  ok("wrong code refused", (await cust.call("POST", "/auth/otp/verify", { phone, code: "000000" })).status === 401);
  const v = await cust.call("POST", "/auth/otp/verify", { phone, code: lastCode(), name: "Rahim Uddin" });
  ok("right code signs in + creates account", v.status === 200 && v.data.phone === phone && cust.jar.size >= 2, v.data);
  ok("code is single-use", (await new Client().call("POST", "/auth/otp/verify", { phone, code: lastCode() })).status === 401);
  ok("/me returns the customer", (await cust.call("GET", "/me")).data.name === "Rahim Uddin");
  ok("customer cannot reach admin API", (await cust.call("GET", "/admin/orders")).status === 401);
  const oldRefresh = cust.jar.get("nb_rt")!;
  ok("refresh rotates tokens", (await cust.call("POST", "/auth/refresh")).status === 200 && cust.jar.get("nb_rt") !== oldRefresh);
  await new Promise((r) => setTimeout(r, 6000)); // past the 5s concurrent-request grace window
  const thief = new Client(); thief.jar.set("nb_rt", oldRefresh);
  ok("stolen (old) refresh token refused", (await thief.call("POST", "/auth/refresh")).status === 401);
  ok("…and it kills the whole session (theft detection)", (await cust.call("POST", "/auth/refresh")).status === 401);
  const brute = new Client(); await brute.call("POST", "/auth/otp/request", { phone: "01811222444" });
  let last = 0; for (let i = 0; i < 7; i++) last = (await brute.call("POST", "/auth/otp/verify", { phone: "01811222444", code: String(100000 + i) })).status;
  ok("OTP brute force locked out (429)", last === 429);

  console.log("Logout + brute force");
  const lo = new Client(); const lg = await lo.call("POST", "/admin/auth/login", { email: EMAIL, password: PASSWORD });
  const lv = await lo.call("POST", "/admin/auth/mfa/verify", { challenge: lg.data.challenge, code: hotp(secret, Math.floor(Date.now() / 30000) + 1) });
  ok("2FA code from the next window also works (clock drift)", lv.status === 200);
  const stolenAccess = lo.jar.get("nb_admin_at")!;
  await lo.call("POST", "/admin/auth/logout");
  const reuse = new Client(); reuse.jar.set("nb_admin_at", stolenAccess);
  ok("access token is dead right after logout", (await reuse.call("GET", "/admin/auth/me")).status === 401);
  let blocked = 0; for (let i = 0; i < 8; i++) if ((await new Client().call("POST", "/admin/auth/login", { email: EMAIL, password: "guess-number-" + i + "-xx" })).status === 429) blocked++;
  ok("password guessing gets rate limited (429)", blocked >= 1, blocked);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
