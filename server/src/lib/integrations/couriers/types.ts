export type Provider = "steadfast" | "pathao" | "redx";

/** What every courier needs to create a parcel. */
export interface ParcelInput {
  orderNumber: string; customerName: string; phone: string; address: string;
  codAmount: number; itemCount: number; note?: string;
}
export interface ParcelResult { consignmentId: string; trackingStatus: string }

/** Common label used by the admin UI. Provider statuses are mapped onto these where possible. */
export function normaliseStatus(raw: string): string {
  const s = raw.toLowerCase().replace(/[_-]+/g, " ");
  if (/deliver(ed)?$|delivered/.test(s) && !/out for|pending/.test(s)) return "Delivered";
  if (/out for delivery|on the way|with rider/.test(s)) return "Out for delivery";
  if (/pick(ed)? ?up|picked/.test(s)) return "Picked up";
  if (/transit|hub|sort|arriv|dispatch/.test(s)) return "In transit";
  if (/cancel/.test(s)) return "Cancelled";
  if (/return/.test(s)) return "Returned";
  if (/pending|review|created|placed|request/.test(s)) return "Parcel created";
  return raw;
}

/** fetch with a hard 15 second limit, so a slow courier cannot hang our server. */
export const cfetch = (url: string, init?: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(15_000), redirect: "error" });

export async function json<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any;
  try { data = JSON.parse(text); } catch { throw new Error(`Courier returned an unexpected response (${res.status}).`); }
  if (!res.ok) throw new Error(String(data?.message ?? data?.error ?? `Courier error ${res.status}`).slice(0, 200));
  return data as T;
}
