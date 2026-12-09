# Nunest Bucket

Premium e-commerce storefront and admin dashboard. **Frontend Phase 1**: Next.js (App Router), TypeScript, Tailwind CSS, dummy JSON data. No backend needed.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Production check: `npm run build && npm start`. Other scripts: `npm run typecheck`, `npm test`.

## Demo logins

| Area | How to sign in |
|---|---|
| Admin (`/admin`) | `admin@nunestbucket.com` / `admin123` |
| Customer (`/account`) | phone `01700000000` (no password) |
| Track an order (`/track-order`) | `NB-20261204-0001` + `01700000000` |
| Coupons to try | `WELCOME10`, `SAVE100`, `SOCKS50` (`OLD20` is expired on purpose) |

Admin has a **Reset demo data** button in the top bar.

## Look and motion

- Pictures are neutral placeholder surfaces. Drop real photos in `public/images` and use paths like `/images/products/a.jpg` (products, categories, sliders). The layout is built to look good with photos.
- Motion: word-by-word hero entrance, picture wipe, rotating badge, pointer drift (GSAP), scroll reveals, count-up numbers, hide-on-scroll header with reading-progress line, slide-in bag drawer, animated product cards and dialogs. All of it switches off for visitors who prefer reduced motion.
- Colours, spacing, buttons and keyframes live in `src/app/globals.css`.

## How the code is organised

```
src/
  app/            Pages. (store)/ = customer site, admin/ = dashboard (separate layouts)
  components/     ui/ (buttons, modal), common/, storefront/, admin/
  config/         store.ts, delivery.ts, seo.ts  (edit these instead of a settings screen)
  data/           Dummy JSON (products, orders, locations...)
  hooks/          Data hooks (TanStack Query) and the cart summary
  lib/            Pure logic: pricing.ts (totals, coupons), delivery.ts, status.ts, validation.ts
  services/       The ONLY place that touches data
    adapters/     mock.adapter.ts (JSON + localStorage) and api.adapter.ts (future REST)
    modules/      products, orders, coupons, delivery, couriers, analytics...
  store/          Zustand: cart, wishlist, session
  types/          All entity types
```

**Data flow:** page → hook → service → adapter (mock or API). Components never import JSON.
To connect a real backend: build the endpoints, then set `NEXT_PUBLIC_DATA_MODE=api` in `.env.local`.

**Money rules** live in `src/lib/pricing.ts`: coupon checks, free-delivery campaigns and order totals. Delivery fees come from `src/config/delivery.ts` using an explicit area → zone list.

## Speed choices (the old site's main problem)

- Admin and storefront are separate route groups. Admin code and Recharts never load on customer pages.
- Server-rendered pages, `next/font`, build-time Tailwind (no CDN), lazy seed data, lazy GSAP.
- Product artwork is inline SVG (zero image requests). Real photos use `next/image`.
- No Meta Pixel is installed. When you add it, load it after interaction or idle.

## Speed when you navigate

- `npm run dev` starts Next.js with Turbopack and then visits every page once in the background. In development Next compiles a page the first time it is opened, which is the short pause you noticed on first navigation. The warm-up removes it (wait for "Warm-up finished" in the terminal). If anything misbehaves, `npm run dev:classic` runs the plain dev server.
- A production build has no first-visit pause: `npm run build && npm start`.
- Pages show an instant loading skeleton while they load, page data is fetched in the background once the browser is idle, and page code is prefetched, for both the store and the admin.

## Admin guide

- **Descriptions** (product and category) use a rich text editor: bold, italic, headings, lists, quotes and links. Saved text is cleaned so only safe formatting is kept.
- **URL slugs** are created automatically from names and are no longer shown in the admin.
- **Details:** the eye icon on any row opens a read-only details view (with an Edit button).
- **Free delivery and coupons:** choose products (or categories) from a searchable list, or switch to **Enter IDs** and type them.
- **Demo login:** the admin login page has a **Quick demo login** button. Remove it before launch (set `quickLogin` to false in `src/config/store.ts`, or delete the block marked DEMO ONLY in `src/app/admin/login/page.tsx`).

- **Orders:** new orders appear on the left in blue. Press **Confirm order** and the order moves to the right-hand Processed list. Statuses are colour-coded.
- **Customers:** accounts and guest buyers, what each ordered, **Show orders** for the full history, and **Export CSV** (customers, or every product bought).
- **Analytics:** period filter (7, 30, 90 days or all time), revenue, top products, districts, delivery zones, order hours, repeat buyers, stock and coupon performance.
- **Images:** every image field has an **Upload** button. Files are saved in `public/uploads` inside this project. This works with `npm run dev` and a self-hosted `next start`. Serverless hosts (such as Vercel) cannot write to disk, so use real storage when the backend is built.
- **Top bar:** the scrolling message bar above the navigation is edited in **Admin > Top bar**.
- **Couriers (Steadfast, Pathao, RedX):** parcels are simulated until you add that courier's keys to `.env.local` (see `.env.example`) and restart. Then the page shows **Connected** and books and tracks real parcels through our server route (`/api/courier`), so keys never reach the browser. The API calls follow each courier's published API as I know it, but I could not test them without your credentials, so test with each courier's sandbox first and check the field names against their current documentation.

## Setup tasks (run once)

**1. Full upazila list** (needs internet, uses the MIT-licensed open dataset)
```bash
npm run locations
```
Rebuilds `src/data/locations/bangladesh.json` with all 8 divisions, 64 districts and about 494 upazilas, keeps the Dhaka city thanas, and warns if any delivery area no longer matches. Check the dataset licence once more before launch.

**2. Dhaka suburban list**: edit `src/config/delivery-areas.json` (no code changes). Keys look like `"dhaka/savar"`. The unit test `npm test` fails if a key does not exist in the location data.

**3. Speed and accessibility checks** (needs Chrome)
```bash
npm run build && npm start        # terminal 1
npm run audit                     # terminal 2: Lighthouse on home, shop, product (mobile + desktop)
npm run check:bundles             # after build: proves no admin/chart code ships to storefront pages
```

**4. Swiper** is installed and powers the product rows on the homepage (swipe on phones, arrows on desktop). The hero uses a small custom slider to keep it light.

## Other things to finish before launch

1. **Client details**: contact info, social links and About copy in `src/config/store.ts` and `about/page.tsx` are placeholders.
2. **Real images/videos**: put files in `public/images` and `public/videos`, then use paths such as `/images/products/a.jpg`. Text starting `art:` is the built-in placeholder artwork.
3. **Meta Pixel**: set `NEXT_PUBLIC_META_PIXEL_ID` in `.env.local`. It loads only after the visitor interacts.
4. **Security**: admin login, customer sign-in and orders are demo-only and stored in the browser. Real auth, server-side validation and order storage need the backend.
5. Regenerate dummy data: `python3 scripts/generate-data.py`. Run `npm run typecheck` once; builds do not block on type errors.
