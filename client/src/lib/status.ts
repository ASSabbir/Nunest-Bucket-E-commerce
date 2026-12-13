import type { OrderStatus } from "@/types";

export const statusLabels: Record<OrderStatus, string> = {
  order_placed: "Order placed", order_confirmed: "Order confirmed", processing: "Processing",
  ready_for_shipment: "Ready for shipment", shipped: "Shipped", out_for_delivery: "Out for delivery",
  delivered: "Delivered", cancelled: "Cancelled", returned: "Returned",
};

/** The normal forward path of an order. */
export const statusFlow: OrderStatus[] = [
  "order_placed", "order_confirmed", "processing", "ready_for_shipment",
  "shipped", "out_for_delivery", "delivered",
];

/**
 * Allowed moves (BR-ORD): forward one step at a time, cancel before shipping,
 * return after shipping. No skipping or reversing.
 */
export function allowedNext(current: OrderStatus): OrderStatus[] {
  if (current === "cancelled" || current === "returned") return [];
  if (current === "delivered") return ["returned"];
  const i = statusFlow.indexOf(current);
  const next: OrderStatus[] = i < statusFlow.length - 1 ? [statusFlow[i + 1]] : [];
  next.push(i >= statusFlow.indexOf("shipped") ? "returned" : "cancelled");
  return next;
}

// One colour per stage so a status is recognisable at a glance. New orders are blue.
const tones: Record<OrderStatus, string> = {
  order_placed: "bg-blue-100 text-blue-700",
  order_confirmed: "bg-indigo-100 text-indigo-700",
  processing: "bg-amber-100 text-amber-800",
  ready_for_shipment: "bg-violet-100 text-violet-700",
  shipped: "bg-sky-100 text-sky-700",
  out_for_delivery: "bg-cyan-100 text-cyan-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
  returned: "bg-orange-100 text-orange-700",
};
export const statusTone = (s: OrderStatus) => tones[s];

/** Solid dot colours for lists and charts. */
export const statusDot: Record<OrderStatus, string> = {
  order_placed: "bg-blue-500", order_confirmed: "bg-indigo-500", processing: "bg-amber-500", ready_for_shipment: "bg-violet-500",
  shipped: "bg-sky-500", out_for_delivery: "bg-cyan-500", delivered: "bg-emerald-500", cancelled: "bg-red-500", returned: "bg-orange-500",
};
