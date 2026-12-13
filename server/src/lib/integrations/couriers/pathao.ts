import { cfetch, json, normaliseStatus, type ParcelInput, type ParcelResult } from "./types";

// Pathao Courier merchant API (Hermes). Add these to .env.local:
//   PATHAO_BASE_URL (sandbox: https://courier-api-sandbox.pathao.com), PATHAO_CLIENT_ID, PATHAO_CLIENT_SECRET,
//   PATHAO_USERNAME, PATHAO_PASSWORD, PATHAO_STORE_ID
// Check field names against Pathao's current API documentation with your own credentials.
const BASE = process.env.PATHAO_BASE_URL ?? "https://api-hermes.pathao.com";

export const pathaoConfigured = () =>
  Boolean(process.env.PATHAO_CLIENT_ID && process.env.PATHAO_CLIENT_SECRET && process.env.PATHAO_USERNAME && process.env.PATHAO_PASSWORD && process.env.PATHAO_STORE_ID);

let cached: { token: string; expires: number } | null = null;

/** Pathao uses short-lived tokens. We fetch one and reuse it until it expires. */
async function token(): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const data = await json<any>(await cfetch(`${BASE}/aladdin/api/v1/issue-token`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.PATHAO_CLIENT_ID, client_secret: process.env.PATHAO_CLIENT_SECRET,
      username: process.env.PATHAO_USERNAME, password: process.env.PATHAO_PASSWORD, grant_type: "password",
    }),
  }));
  cached = { token: data.access_token, expires: Date.now() + (Number(data.expires_in) || 3600) * 1000 };
  return cached.token;
}
const auth = async () => ({ Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", Accept: "application/json" });

export async function createPathaoParcel(p: ParcelInput): Promise<ParcelResult> {
  const data = await json<any>(await cfetch(`${BASE}/aladdin/api/v1/orders`, {
    method: "POST", headers: await auth(),
    body: JSON.stringify({
      store_id: Number(process.env.PATHAO_STORE_ID), merchant_order_id: p.orderNumber, recipient_name: p.customerName, recipient_phone: p.phone,
      recipient_address: p.address, delivery_type: 48, item_type: 2, special_instruction: p.note ?? "", item_quantity: p.itemCount,
      item_weight: 0.5, amount_to_collect: p.codAmount, item_description: `Order ${p.orderNumber}`,
    }),
  }));
  const d = data.data;
  if (!d?.consignment_id) throw new Error(data.message ?? "Pathao did not return a consignment ID.");
  return { consignmentId: String(d.consignment_id), trackingStatus: normaliseStatus(d.order_status ?? "Pending") };
}

export async function trackPathao(consignmentId: string): Promise<string> {
  const data = await json<any>(await cfetch(`${BASE}/aladdin/api/v1/orders/${consignmentId}/info`, { headers: await auth() }));
  return normaliseStatus(String(data.data?.order_status ?? "unknown"));
}
