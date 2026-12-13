export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { z } from "zod";
import { route } from "@/lib/http/handler";
import { toCustomer } from "@/lib/serialize";
import { emailField } from "@/lib/validation";
import { getMe, updateMe } from "@/services/customer-auth";

export const GET = route({ auth: "customer" }, async ({ customer }) => toCustomer(await getMe(customer.id)));

export const PATCH = route({ auth: "customer", body: z.object({ name: z.string().trim().min(2).max(100).optional(), email: emailField.nullable().optional() }) }, async ({ customer, body }) =>
  updateMe(customer.id, body));
