# Connecting the storefront and admin to this backend

These files are **drop-in replacements** for the frontend project. They keep your UI components and types unchanged.

1. In the frontend `.env.local`:  `NEXT_PUBLIC_DATA_MODE=api` and `NEXT_PUBLIC_API_URL=http://localhost:4000` (see `.env.local.example`).
2. Copy `src/services/**` from this folder over the frontend's `src/services/**`.
3. In the frontend `next.config`, allow images from the API host (uploaded product photos), e.g.
   `images: { remotePatterns: [{ protocol: "http", hostname: "localhost", port: "4000" }] }` (use your https API host in production).
4. Backend `.env`: `ALLOWED_ORIGINS=http://localhost:3000` (your frontend address).
5. Delete the frontend's own `src/app/api/courier`, `src/app/api/upload` and `src/lib/server-auth.ts` / `middleware.ts` demo logic once the pages below are switched (the backend now does that work, with real security).

## Screens that still need a small UI change
The backend replaced demo shortcuts with real security, so these three screens must call the new flows:

| Screen | Change |
|---|---|
| **Admin login** | Use `adminAuthService.login()`. If it returns `mfa_setup`, show the QR (`otpauthUrl`) + a code box, then `mfaEnable()` and show the 10 recovery codes once. If `mfa`, show a code box → `verifyMfa()`. Protect admin pages by calling `adminAuthService.me()` (401 → login page). Remove the demo credentials from `config/store.ts`. |
| **Customer sign in / register** | Phone → `customersService.requestOtp()` → 6-digit box → `verifyOtp(phone, code, name)`. Replace the old `login`/`register`. |
| **Checkout** | Already works: `ordersService.place()` sends only product ids, quantities and the address. Show the server's returned total (it can differ from the on-screen preview if prices changed). Use one `Idempotency-Key` per checkout attempt. |

Ask me and I will make these three UI changes in your frontend project.

Also: the frontend currently pins `next@15.1.6`, which has a published critical vulnerability (CVE-2025-66478). Upgrade it to a patched 15.x release (this backend uses 15.5.29).
