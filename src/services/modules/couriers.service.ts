import { dataAdapter } from "../adapters";
import { ordersService } from "./orders.service";
import { statusFlow } from "@/lib/status";
import type { CourierProvider, CourierShipment, Order, OrderStatus } from "@/types";

// Parcel journey. Each step can also move the customer-facing order status forward.
export const parcelSteps: { label: string; orderStatus?: OrderStatus }[] = [
  { label: "Parcel created" },
  { label: "Picked up", orderStatus: "shipped" },
  { label: "In transit" },
  { label: "Out for delivery", orderStatus: "out_for_delivery" },
  { label: "Delivered", orderStatus: "delivered" },
];

/** Walk an order forward, one allowed step at a time, until it reaches `target`. */
async function syncOrderTo(orderId: string, target: OrderStatus) {
  const order = await ordersService.getById(orderId);
  if (!order) return;
  let current = order.status;
  while (statusFlow.indexOf(current) >= 0 && statusFlow.indexOf(current) < statusFlow.indexOf(target)) {
    const step = statusFlow[statusFlow.indexOf(current) + 1];
    await ordersService.updateStatus(order.id, step, "courier");
    current = step;
  }
}

/** Calls our own server route (which holds the courier keys). */
async function api<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/courier", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Courier request failed.");
  return data as T;
}

export const couriersService = {
  list: () => dataAdapter.shipments.list(),

  /** Which couriers have real API keys on the server. */
  async connected(): Promise<Record<CourierProvider, boolean>> {
    try {
      const res = await fetch("/api/courier");
      return res.ok ? (await res.json()).providers : { steadfast: false, pathao: false, redx: false };
    } catch { return { steadfast: false, pathao: false, redx: false }; }
  },

  /** Books a real parcel when the courier is connected, otherwise creates a simulated one. */
  async createParcel(order: Order, provider: CourierProvider, live: boolean) {
    const prefix = { steadfast: "SF", pathao: "PT", redx: "RX" }[provider];
    let consignmentId = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
    let trackingStatus = "Parcel created";

    if (live) {
      const a = order.address;
      const result = await api<{ consignmentId: string; trackingStatus: string }>({
        action: "create", provider,
        parcel: {
          orderNumber: order.orderNumber, customerName: order.customer.fullName, phone: order.customer.phone,
          address: `${a.fullAddress}, ${a.area}, ${a.upazilaName}, ${a.districtName}`,
          codAmount: order.total, itemCount: order.items.reduce((n, i) => n + i.quantity, 0), note: a.instructions,
        },
      });
      consignmentId = result.consignmentId;
      trackingStatus = result.trackingStatus;
    }
    const shipment: CourierShipment = {
      id: `ship-${Date.now()}`, orderId: order.id, provider, consignmentId, trackingStatus, live,
      history: [{ status: trackingStatus, at: new Date().toISOString() }],
    };
    await dataAdapter.shipments.upsert(shipment);
    // A parcel exists, so the order is at least ready for shipment.
    await syncOrderTo(order.id, "ready_for_shipment");
    return shipment;
  },

  /** Live parcels: ask the courier for the latest status and update the order to match. */
  async refresh(shipment: CourierShipment) {
    const { trackingStatus } = await api<{ trackingStatus: string }>({ action: "track", provider: shipment.provider, consignmentId: shipment.consignmentId });
    if (trackingStatus === shipment.trackingStatus) return shipment;
    const target = parcelSteps.find((s) => s.label === trackingStatus)?.orderStatus;
    if (target) await syncOrderTo(shipment.orderId, target);
    return dataAdapter.shipments.upsert({ ...shipment, trackingStatus, history: [...shipment.history, { status: trackingStatus, at: new Date().toISOString() }] });
  },

  /** Simulated parcels: move to the next step. */
  async advance(shipment: CourierShipment) {
    const next = parcelSteps[parcelSteps.findIndex((s) => s.label === shipment.trackingStatus) + 1];
    if (!next) return shipment;
    if (next.orderStatus) await syncOrderTo(shipment.orderId, next.orderStatus);
    return dataAdapter.shipments.upsert({ ...shipment, trackingStatus: next.label, history: [...shipment.history, { status: next.label, at: new Date().toISOString() }] });
  },
};
