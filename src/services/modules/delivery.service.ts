import { dataAdapter } from "../adapters";
import { getDeliveryFee, resolveZone } from "@/lib/delivery";

export const deliveryService = {
  getLocations: () => dataAdapter.locations.get(),
  /** Price a delivery for a chosen address. */
  quote(districtId: string, upazilaId: string) {
    const zone = resolveZone(districtId, upazilaId);
    return { zone, fee: getDeliveryFee(zone) };
  },
};
