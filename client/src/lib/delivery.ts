import { deliveryZones, zoneMapping } from "@/config/delivery";
import type { ZoneId } from "@/types";

/** Look up the delivery zone from an explicit mapping, never from a broad district name. */
export function resolveZone(districtId: string, upazilaId: string): ZoneId {
  const key = `${districtId}/${upazilaId}`;
  if (zoneMapping.inside_dhaka.includes(key)) return "inside_dhaka";
  if (zoneMapping.dhaka_suburban.includes(key)) return "dhaka_suburban";
  return "outside_dhaka";
}

export const getDeliveryFee = (zone: ZoneId) => deliveryZones[zone].charge;
export const getZoneLabel = (zone: ZoneId) => deliveryZones[zone].label;
