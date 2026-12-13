import { createPathaoParcel, pathaoConfigured, trackPathao } from "./pathao";
import { createRedxParcel, redxConfigured, trackRedx } from "./redx";
import { createSteadfastParcel, steadfastConfigured, trackSteadfast } from "./steadfast";
import type { ParcelInput, ParcelResult, Provider } from "./types";

/** Which couriers have credentials in the server environment (never exposes the keys). */
export const configuredProviders = (): Record<Provider, boolean> => ({
  steadfast: steadfastConfigured(), pathao: pathaoConfigured(), redx: redxConfigured(),
});

export function createParcel(provider: Provider, input: ParcelInput): Promise<ParcelResult> {
  return { steadfast: createSteadfastParcel, pathao: createPathaoParcel, redx: createRedxParcel }[provider](input);
}

export async function trackParcel(provider: Provider, consignmentId: string): Promise<string> {
  return { steadfast: trackSteadfast, pathao: trackPathao, redx: trackRedx }[provider](consignmentId);
}
