export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { removeAddress } from "@/services/customer-auth";

/** DELETE /me/addresses/0  (0 = the first saved address) */
export const DELETE = route({ auth: "customer", limit: { name: "me-write", max: 20, windowSec: 600, by: "user" } }, async ({ customer, params }) =>
  removeAddress(customer.id, Number(params.index)));