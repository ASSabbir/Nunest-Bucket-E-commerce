import { apiClient } from "../api";
import type { Order, OrderAddress, OrderItem, OrderStatus } from "@/types";

export interface PlaceOrderInput {
  customer: Order["customer"];
  address: OrderAddress;
  items: (OrderItem & { categoryId: string })[];
  couponCode?: string | null;
  saveAddress?: boolean;
}

// The order-success page shows the order that was just placed (kept for this browser tab only).
const LAST = "nb-last-order";
const remember = (o: Order) => { try { sessionStorage.setItem(LAST, JSON.stringify(o)); } catch { /* private mode */ } return o; };

export const ordersService = {
  /** Admin only: all orders, newest first. */
  list: () => apiClient.get<Order[]>("/admin/orders").then((r) => r.data),

  /** Success page: the order just placed. Admin screens read it from the server. */
  async getById(id: string): Promise<Order | undefined> {
    try { const c = JSON.parse(sessionStorage.getItem(LAST) ?? "null") as Order | null; if (c?.id === id) return c; } catch { /* ignore */ }
    try { return (await apiClient.get<Order>(`/admin/orders/${id}`)).data; } catch { return undefined; }
  },

  /** Signed-in customer: every order placed with their verified phone number. */
  listByPhone: (_phone?: string) => apiClient.get<Order[]>("/me/orders").then((r) => r.data),

  /** Customer tracking by order number + phone. */
  track: (orderNumber: string, phone: string) => apiClient.post<Order>("/orders/track", { orderNumber, phone }).then((r) => r.data),

  /**
   * Sends only WHAT was bought (product, quantity, options) and WHERE. The server looks up the real prices,
   * checks stock and the coupon, prices delivery, and returns the final order.
   * The Idempotency-Key makes a double click or a retry safe (it cannot create two orders).
   */
  async place(input: PlaceOrderInput, idempotencyKey: string = crypto.randomUUID().replace(/-/g, "")): Promise<Order> {
    const { data } = await apiClient.post<Order>("/orders", {
      customer: input.customer,
      address: input.address,
      items: input.items.map((i) => ({ productId: i.productId, quantity: i.quantity, selectedVariants: i.selectedVariants ?? {} })),
      couponCode: input.couponCode || undefined,
      saveAddress: input.saveAddress || undefined,
    }, { headers: { "Idempotency-Key": idempotencyKey } });
    return remember(data);
  },

  updateStatus: (orderId: string, status: OrderStatus, _actor?: string, note?: string) =>
    apiClient.post<Order>(`/admin/orders/${orderId}/status`, { status, note }).then((r) => r.data),

  addNote: (orderId: string, note: string) => apiClient.post(`/admin/orders/${orderId}/notes`, { note }).then(() => undefined),
};