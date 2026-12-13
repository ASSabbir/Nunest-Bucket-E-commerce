import { createPathaoParcel, pathaoConfigured, trackPathao } from "./pathao";
import { createRedxParcel, redxConfigured, trackRedx } from "./redx";
import { createSteadfastParcel, steadfastConfigured, trackSteadfast } from "./steadfast";
import type { ParcelInput, ParcelResult, Provider } from "./types";

/** Which couriers have credentials in the server environment (never exposes the keys). */
export const configuredProviders = (): Record<Provider, boolean> => ({
  steadfast: steadfastConfigured(), pathao: pathaoConfigured(), redx: redxConfigured(),
});

export const createParcel = (provider: Provider, input: ParcelInput): Promise<ParcelResult> =>
  ({ steadfast: createSteadfastParcel, pathao: createPathaoParcel, redx: createRedxParcel })[provider](input);

export const trackParcel = (provider: Provider, consignmentId: string): Promise<string> =>
  ({ steadfast: trackSteadfast, pathao: trackPathao, redx: trackRedx })[provider](consignmentId);
