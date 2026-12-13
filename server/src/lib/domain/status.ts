import type { OrderStatus } from "./types";

export const statusFlow: OrderStatus[] = [
  "order_placed", "order_confirmed", "processing", "ready_for_shipment", "shipped", "out_for_delivery", "delivered",
];

/** Allowed moves: forward one step at a time, cancel before shipping, return after shipping. */
export function allowedNext(current: OrderStatus): OrderStatus[] {
  if (current === "cancelled" || current === "returned") return [];
  if (current === "delivered") return ["returned"];
  const i = statusFlow.indexOf(current);
  const next: OrderStatus[] = i < statusFlow.length - 1 ? [statusFlow[i + 1]] : [];
  next.push(i >= statusFlow.indexOf("shipped") ? "returned" : "cancelled");
  return next;
}

export const ORDER_STATUSES: OrderStatus[] = [...statusFlow, "cancelled", "returned"];
