# Nunest Bucket: Backend

Secure e-commerce API for the Nunest Bucket storefront.
**Next.js (API routes only) · PostgreSQL · Redis · TypeScript**

## Run it (3 minutes)

```bash
npm install
npm run setup          # creates .env with a freshly generated secret
npm run db:migrate     # creates the tables
npm run db:seed        # demo products (optional)
npm run admin:create   # creates YOUR owner login (no default password exists)
npm run dev            # http://localhost:4000/api/v1/health
```

Out of the box, `.env` uses an **embedded database and in-memory store**, so it runs with nothing else installed.
That shortcut is **refused in production**. When you have your real servers, put them in `.env`:

```
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/nunest?sslmode=require
REDIS_URL=rediss://default:PASSWORD@HOST:6379
```
then run `npm run db:migrate` again. For local Postgres + Redis: `docker compose up -d` (see `docker-compose.yml`).

First admin sign-in asks you to scan a QR code with an authenticator app (2FA) and gives you 10 recovery codes. Save them.

## Connect the frontend
See `frontend-integration/README.md`. The backend's data shapes match your frontend's types exactly.

## What makes it hard to attack

| Risk | Protection |
|---|---|
| Customer edits price/total in the browser | Server ignores all money fields. It reads prices from the database, re-checks coupons, prices delivery from the address. |
| Two buyers take the last item | One guarded `UPDATE … WHERE stock >= n` per product + a database `CHECK (stock >= 0)`. Cannot go negative. |
| Double-click / retry makes two orders | `Idempotency-Key` header; unique in the database. |
| Stolen database | Passwords: Argon2id + secret pepper. 2FA secrets: AES-256-GCM encrypted. OTP codes, refresh tokens, recovery codes: stored only as keyed hashes. |
| Password guessing | Per-IP, per-account, per-email limits (Redis), account lockout, identical error + equal timing for unknown emails. |
| Stolen login cookie | HttpOnly + Secure + SameSite, `__Host-` prefix in production. Access token lives 10 min. Refresh tokens rotate on every use; a replayed old one kills the session. Logout revokes instantly. |
| Admin takeover | 2FA mandatory in production (server refuses to start without it). One-time recovery codes. Used 2FA codes cannot be replayed. |
| CSRF / cross-site calls | Strict origin allow-list (CORS + per-request Origin check), JSON-only bodies, SameSite cookies. |
| SQL injection | All queries parameterised (Drizzle ORM). |
| XSS via product text | Descriptions sanitised server-side (allow-list), media references validated (no `javascript:` / `data:`). |
| Malicious uploads | Type detected from file bytes (not name), 5 MB limit, random file names, `nosniff` + sandbox headers. SVG not accepted. |
| SMS bombing / OTP guessing | 60 s cooldown, 5/hour per number, 10/hour per IP, 5 tries per code, single-use. |
| Fake Cash-on-Delivery orders | Per-number open-order limit, per-IP and per-number rate limits, optional "login required". |
| Leaks | Drafts never public; staff notes hidden from customers; generic errors; no stack traces; secrets validated at boot; structured logs without personal data. |
| Accountability | Append-only audit log of logins, 2FA events, every admin change, order status moves. |

Security headers (HSTS, CSP, nosniff, frame deny…) are sent on every response.

## Before you go live (checklist)
1. Use real `DATABASE_URL` (TLS) and `REDIS_URL` (TLS, password). Keep both off the public internet.
2. `NODE_ENV=production`, HTTPS everywhere, set `ALLOWED_ORIGINS`, `PUBLIC_API_URL`, `TRUST_PROXY` (`cloudflare` or `proxy:1`), `COOKIE_SAMESITE` (`strict` when frontend and API share a domain like `www.shop.com` + `api.shop.com`).
3. Put Cloudflare (or similar WAF) in front.
4. Set `SMS_PROVIDER` and keys; **send a real test SMS**. The BulkSMSBD call follows their public API but was **not tested against their service**.
5. Move uploads to S3/R2 (`STORAGE_DRIVER=s3`) or mount a persistent disk for `./uploads`.
6. Add courier keys and book one real test parcel per courier. The courier code is ported from your frontend and **was not tested against live courier APIs**.
7. Back up Postgres daily and **test a restore**. Back up `APP_SECRET` separately (losing it invalidates 2FA secrets).
8. Run `npm audit`, keep dependencies updated, and get an independent penetration test before taking real money or customer data. No software is "unhackable"; this is built to the level a careful senior engineer would, and tested as below.

## Tests
```bash
npm test                       # 19 unit tests (pricing, coupons, 2FA vs RFC 6238, uploads, passwords…)
npm run dev                    # in another terminal
E2E_LOG=server.log npm run test:e2e   # 77 live checks (see scripts/e2e.ts). Use a throwaway database.
```
Verified on: embedded Postgres and real PostgreSQL 16 + Redis 7. Production mode boot checked.

## Known limits (honest list)
- Cash on Delivery only (no online payment gateway yet). Adding bKash/SSLCommerz is a separate integration.
- No email sending; no courier webhooks (use the "refresh" button); there is no emailed password-reset link (an owner can change passwords in the panel and create team accounts; a lost authenticator is reset on the server with `npm run admin:reset-mfa -- email`).
- Locking an admin account by repeated wrong passwords is a trade-off: an attacker can slow a real admin's login for 15 minutes, but cannot get in.
- Order line items are stored as a JSON snapshot on the order (simple and exact). Heavy reporting at very large scale may want a separate items table.
- The Dockerfile and S3 upload path are provided but were not run in this environment.
- `npm audit` reports a PostCSS advisory inside Next.js; this API does not process CSS, so it is not reachable.
