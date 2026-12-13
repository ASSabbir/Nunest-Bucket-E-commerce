import { apiClient } from "../api";
import type { Order, OrderAddress, OrderItem, OrderStatus } from "@/types";

export interface PlaceOrderInput {
  customer: Order["customer"];
  address: OrderAddress;
  items: (OrderItem & { categoryId: string })[];
  couponCode?: string | null;
  saveAddress?: boolean;
}

const LAST = "nb-last-order";
const keep = (o: Order) => { try { sessionStorage.setItem(LAST, JSON.stringify(o)); } catch { /* private mode */ } return o; };

export const ordersService = {
  /** Admin only: all orders, newest first. */
  list: () => apiClient.get<Order[]>("/admin/orders").then((r) => r.data),

  /** The order-success page reads the order just placed. Admin pages read it from the server. */
  async getById(id: string): Promise<Order | undefined> {
    try { const c = JSON.parse(sessionStorage.getItem(LAST) ?? "null") as Order | null; if (c?.id === id) return c; } catch { /* ignore */ }
    try { return (await apiClient.get<Order>(`/admin/orders/${id}`)).data; } catch { return undefined; }
  },

  /** Signed-in customer: every order placed with their verified phone number. */
  listByPhone: (_phone?: string) => apiClient.get<Order[]>("/me/orders").then((r) => r.data),

  track: (orderNumber: string, phone: string) => apiClient.post<Order>("/orders/track", { orderNumber, phone }).then((r) => r.data),

  /**
   * Sends only WHAT was bought (product, quantity, options) and WHERE. The server looks up the
   * real prices, checks stock and coupon, prices delivery, and returns the final order.
   * One Idempotency-Key per checkout attempt makes a double-click or retry safe.
   */
  async place(input: PlaceOrderInput, idempotencyKey: string = crypto.randomUUID().replace(/-/g, "")): Promise<Order> {
    const { data } = await apiClient.post<Order>("/orders", {
      customer: input.customer,
      address: input.address,
      items: input.items.map((i) => ({ productId: i.productId, quantity: i.quantity, selectedVariants: i.selectedVariants ?? {} })),
      couponCode: input.couponCode || undefined,
      saveAddress: input.saveAddress,
    }, { headers: { "Idempotency-Key": idempotencyKey } });
    return keep(data);
  },

  updateStatus: (orderId: string, status: OrderStatus, _actor?: string, note?: string) =>
    apiClient.post<Order>(`/admin/orders/${orderId}/status`, { status, note }).then((r) => r.data),

  addNote: (orderId: string, note: string) => apiClient.post<Order>(`/admin/orders/${orderId}/notes`, { note }).then(() => undefined),
};
