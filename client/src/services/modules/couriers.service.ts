import { apiClient } from "../api";
import type { CourierProvider, CourierShipment, Order, OrderStatus } from "@/types";

// Parcel journey. Each step can also move the customer-facing order status forward (the server does that).
export const parcelSteps: { label: string; orderStatus?: OrderStatus }[] = [
  { label: "Parcel created" },
  { label: "Picked up", orderStatus: "shipped" },
  { label: "In transit" },
  { label: "Out for delivery", orderStatus: "out_for_delivery" },
  { label: "Delivered", orderStatus: "delivered" },
];

// The courier keys live on the backend server only. The browser just asks it to act.
export const couriersService = {
  list: () => apiClient.get<{ shipments: CourierShipment[] }>("/admin/couriers").then((r) => r.data.shipments),

  /** Which couriers have real API keys on the server. */
  async connected(): Promise<Record<CourierProvider, boolean>> {
    try { return (await apiClient.get<{ providers: Record<CourierProvider, boolean> }>("/admin/couriers")).data.providers; }
    catch { return { steadfast: false, pathao: false, redx: false }; }
  },

  /** Books a real parcel when the courier is connected, otherwise a simulated one (development only). */
  createParcel: (order: Order, provider: CourierProvider, _live?: boolean) =>
    apiClient.post<CourierShipment>("/admin/couriers/parcels", { orderId: order.id, provider }).then((r) => r.data),

  /** Live parcels: ask the courier for the latest status. */
  refresh: (shipment: CourierShipment) => apiClient.post<CourierShipment>(`/admin/couriers/parcels/${shipment.id}/refresh`).then((r) => r.data),

  /** Simulated parcels: move to the next step. */
  advance: (shipment: CourierShipment) => apiClient.post<CourierShipment>(`/admin/couriers/parcels/${shipment.id}/advance`).then((r) => r.data),
};