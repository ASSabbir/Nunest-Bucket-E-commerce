# API reference

Base URL: `http://localhost:4000/api/v1`. JSON in, JSON out. Errors look like `{ "error": "code", "message": "Friendly text" }`.
Login uses **HttpOnly cookies**. Browsers must send requests with credentials (`withCredentials: true`) from an origin listed in `ALLOWED_ORIGINS`.

## Public (no login)
| Method & path | What it does |
|---|---|
| `GET /health`, `GET /ready` | Liveness / database + Redis check |
| `GET /products` `/categories` `/sliders` `/announcements` `/campaigns` | Storefront data (**active items only**) |
| `GET /locations` | Divisions, districts, upazilas |
| `GET /delivery/quote?districtId=&upazilaId=` | `{ zone, label, fee }` |
| `POST /coupons/validate` | `{ code, items:[{productId,quantity}] }` → discount from real prices |
| `POST /orders` | Place a COD order. Body: `customer`, `address`, `items:[{productId,quantity,selectedVariants}]`, `couponCode?`. Header `Idempotency-Key` recommended. **Server computes every price.** |
| `POST /orders/track` | `{ orderNumber, phone }` |
| `POST /contact`, `POST /newsletter` | Contact form / email signup |

## Customer (phone + SMS code)
| Method & path | |
|---|---|
| `POST /auth/otp/request` `{phone}` | Send 6-digit code |
| `POST /auth/otp/verify` `{phone, code, name?}` | Sign in (creates the account the first time) |
| `POST /auth/refresh`, `POST /auth/logout` | Renew / end session |
| `GET /me`, `PATCH /me` | Profile |
| `POST /me/addresses` | Save an address |
| `GET /me/orders` | Orders for the verified phone |

## Admin (cookie login + 2FA)
| Method & path | |
|---|---|
| `POST /admin/auth/login` `{email,password}` | → `{step:"done"}` or `{step:"mfa"\|"mfa_setup", challenge}` |
| `POST /admin/auth/mfa/verify` `{challenge, code \| recoveryCode}` | Finish sign-in |
| `POST /admin/auth/mfa/setup` `{challenge}` → `{secret, otpauthUrl}` then `POST /admin/auth/mfa/enable` `{challenge, code}` → `{recoveryCodes}` | First-time 2FA |
| `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `GET /admin/auth/me`, `POST /admin/auth/change-password` | Session |
| `GET /admin/{products,categories,sliders,announcements,coupons,campaigns}` · `PUT /…/:id` · `DELETE /…/:id` | Catalogue CRUD (owner, manager write) |
| `GET /admin/orders?status=&q=&limit=&offset=` (total in `X-Total-Count`) · `GET /admin/orders/:id` | Orders |
| `POST /admin/orders/:id/status` `{status, note?}` · `POST /admin/orders/:id/notes` `{note}` | Workflow |
| `GET /admin/customers` | Customer accounts |
| `GET /admin/couriers` · `POST /admin/couriers/parcels` `{orderId, provider}` · `POST /admin/couriers/parcels/:id/refresh` · `…/advance` | Shipping |
| `POST /admin/upload` (multipart `file`) | Image upload → `{url}` |
| `GET /admin/analytics?days=30` | Dashboard numbers |
| `GET /admin/messages` · `PATCH /admin/messages/:id` | Contact messages |
| `GET /admin/audit-logs` (owner) · `GET/POST /admin/admins` · `PATCH /admin/admins/:id` (owner) | Security log, team |

Roles: **owner** (everything), **manager** (everything except team and audit log), **staff** (orders, customers, couriers; read-only catalogue).
