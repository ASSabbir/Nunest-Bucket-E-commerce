import { readFileSync } from "node:fs";
import path from "node:path";
import type { ZoneId } from "./types";

export interface LocationData {
  divisions: { id: string; name: string; districts: { id: string; name: string }[] }[];
  upazilas: Record<string, { id: string; name: string }[]>;
}

const read = <T>(rel: string): T => JSON.parse(readFileSync(path.join(process.cwd(), rel), "utf8")) as T;

let loc: LocationData | undefined;
let areas: { inside_dhaka: string[]; dhaka_suburban: string[] } | undefined;

export const locations = (): LocationData => (loc ??= read<LocationData>("data/locations/bangladesh.json"));
const delivery = () => (areas ??= read<{ inside_dhaka: string[]; dhaka_suburban: string[] }>("data/delivery-areas.json"));

// Delivery fees (the client's initial rates). Change here, no other code needs touching.
export const deliveryZones: Record<ZoneId, { label: string; charge: number }> = {
  inside_dhaka: { label: "Inside Dhaka", charge: 70 },
  dhaka_suburban: { label: "Dhaka Suburban", charge: 110 },
  outside_dhaka: { label: "Outside Dhaka", charge: 120 },
};

/** Zone from an explicit district/upazila list, never from a broad district name. Unlisted = outside Dhaka. */
export function resolveZone(districtId: string, upazilaId: string): ZoneId {
  const key = `${districtId}/${upazilaId}`;
  if (delivery().inside_dhaka.includes(key)) return "inside_dhaka";
  if (delivery().dhaka_suburban.includes(key)) return "dhaka_suburban";
  return "outside_dhaka";
}

/** Check the three ids form a real division > district > upazila chain, and return the official names. */
export function resolveAddressNames(divisionId: string, districtId: string, upazilaId: string) {
  const data = locations();
  const division = data.divisions.find((d) => d.id === divisionId);
  const district = division?.districts.find((d) => d.id === districtId);
  const upazila = data.upazilas[districtId]?.find((u) => u.id === upazilaId);
  if (!division || !district || !upazila) return null;
  return { divisionName: division.name, districtName: district.name, upazilaName: upazila.name };
}
