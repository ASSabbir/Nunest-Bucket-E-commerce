import { apiClient } from "../api";
import type { CourierProvider, CourierShipment, Order } from "@/types";

// The server holds the courier keys, books parcels and keeps the order status in step.
export const parcelSteps = [
  { label: "Parcel created" }, { label: "Picked up", orderStatus: "shipped" }, { label: "In transit" },
  { label: "Out for delivery", orderStatus: "out_for_delivery" }, { label: "Delivered", orderStatus: "delivered" },
] as const;

export const couriersService = {
  list: () => apiClient.get<{ shipments: CourierShipment[] }>("/admin/couriers").then((r) => r.data.shipments),
  connected: () => apiClient.get<{ providers: Record<CourierProvider, boolean> }>("/admin/couriers").then((r) => r.data.providers),
  createParcel: (order: Order, provider: CourierProvider, _live?: boolean) =>
    apiClient.post<CourierShipment>("/admin/couriers/parcels", { orderId: order.id, provider }).then((r) => r.data),
  refresh: (s: CourierShipment) => apiClient.post<CourierShipment>(`/admin/couriers/parcels/${s.id}/refresh`).then((r) => r.data),
  advance: (s: CourierShipment) => apiClient.post<CourierShipment>(`/admin/couriers/parcels/${s.id}/advance`).then((r) => r.data),
};
