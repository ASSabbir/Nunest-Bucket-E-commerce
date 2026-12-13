export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";
import { resolveAddressNames } from "@/lib/domain/locations";
import { cleanText } from "@/lib/domain/sanitize";
import { badRequest } from "@/lib/errors";
import { addressInput } from "@/lib/validation";
import { addAddress } from "@/services/customer-auth";

export const POST = route({ auth: "customer", body: addressInput, limit: { name: "me-write", max: 20, windowSec: 600, by: "user" } }, async ({ customer, body }) => {
  const names = resolveAddressNames(body.divisionId, body.districtId, body.upazilaId);
  if (!names) throw badRequest("Please choose a valid division, district and upazila.");
  return addAddress(customer.id, { ...body, ...names, area: cleanText(body.area, 200), fullAddress: cleanText(body.fullAddress, 500) });
});
