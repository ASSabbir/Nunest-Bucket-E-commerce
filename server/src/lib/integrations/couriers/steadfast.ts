import { cfetch, json, normaliseStatus, type ParcelInput, type ParcelResult } from "./types";

// Steadfast Courier merchant API. Add STEADFAST_API_KEY and STEADFAST_SECRET_KEY to .env.local.
// Check the field names against Steadfast's current API documentation with your own credentials.
const BASE = process.env.STEADFAST_BASE_URL ?? "https://portal.packzy.com/api/v1";
const headers = () => ({ "Api-Key": process.env.STEADFAST_API_KEY!, "Secret-Key": process.env.STEADFAST_SECRET_KEY!, "Content-Type": "application/json" });

export const steadfastConfigured = () => Boolean(process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY);

export async function createSteadfastParcel(p: ParcelInput): Promise<ParcelResult> {
  const data = await json<any>(await cfetch(`${BASE}/create_order`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ invoice: p.orderNumber, recipient_name: p.customerName, recipient_phone: p.phone, recipient_address: p.address, cod_amount: p.codAmount, note: p.note ?? "" }),
  }));
  const c = data.consignment;
  if (!c?.consignment_id) throw new Error(data.message ?? "Steadfast did not return a consignment ID.");
  return { consignmentId: String(c.consignment_id), trackingStatus: normaliseStatus(c.status ?? "Parcel created") };
}

export async function trackSteadfast(consignmentId: string): Promise<string> {
  const data = await json<any>(await cfetch(`${BASE}/status_by_cid/${consignmentId}`, { headers: headers() }));
  return normaliseStatus(String(data.delivery_status ?? "unknown"));
}
