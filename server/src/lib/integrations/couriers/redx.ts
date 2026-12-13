import { cfetch, json, normaliseStatus, type ParcelInput, type ParcelResult } from "./types";

// RedX merchant API. Add these to .env.local:
//   REDX_ACCESS_TOKEN, REDX_BASE_URL (sandbox: https://sandbox.redx.com.bd/v1.0.0-beta),
//   REDX_DEFAULT_AREA and REDX_DEFAULT_AREA_ID (RedX needs a delivery area for every parcel)
// Check field names against RedX's current API documentation with your own credentials.
// Next step for production: look up the area from the customer's upazila instead of using one default.
const BASE = process.env.REDX_BASE_URL ?? "https://openapi.redx.com.bd/v1.0.0-beta";
const headers = () => ({ "API-ACCESS-TOKEN": `Bearer ${process.env.REDX_ACCESS_TOKEN}`, "Content-Type": "application/json" });

export const redxConfigured = () => Boolean(process.env.REDX_ACCESS_TOKEN && process.env.REDX_DEFAULT_AREA && process.env.REDX_DEFAULT_AREA_ID);

export async function createRedxParcel(p: ParcelInput): Promise<ParcelResult> {
  const data = await json<any>(await cfetch(`${BASE}/parcel`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({
      customer_name: p.customerName, customer_phone: p.phone, delivery_area: process.env.REDX_DEFAULT_AREA, delivery_area_id: Number(process.env.REDX_DEFAULT_AREA_ID),
      customer_address: p.address, merchant_invoice_id: p.orderNumber, cash_collection_amount: String(p.codAmount),
      parcel_weight: 500, value: p.codAmount, instruction: p.note ?? "",
    }),
  }));
  if (!data.tracking_id) throw new Error(data.message ?? "RedX did not return a tracking ID.");
  return { consignmentId: String(data.tracking_id), trackingStatus: "Parcel created" };
}

export async function trackRedx(trackingId: string): Promise<string> {
  const data = await json<any>(await cfetch(`${BASE}/parcel/track/${trackingId}`, { headers: headers() }));
  const last = Array.isArray(data.tracking) ? data.tracking[data.tracking.length - 1] : null;
  return normaliseStatus(String(last?.message_en ?? "unknown"));
}
