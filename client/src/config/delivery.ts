import type { ZoneId } from "@/types";
import areas from "./delivery-areas.json";

// Delivery fees (client's initial rates).
export const deliveryZones: Record<ZoneId, { label: string; charge: number }> = {
  inside_dhaka: { label: "Inside Dhaka", charge: 70 },
  dhaka_suburban: { label: "Dhaka Suburban", charge: 110 },
  outside_dhaka: { label: "Outside Dhaka", charge: 120 },
};

// Explicit area-to-zone mapping, edited in delivery-areas.json (no code changes needed).
// Key format: "<districtId>/<upazilaId>". Anything not listed is "outside_dhaka".
export const zoneMapping: Record<Exclude<ZoneId, "outside_dhaka">, string[]> = {
  inside_dhaka: areas.inside_dhaka,
  dhaka_suburban: areas.dhaka_suburban,
};
