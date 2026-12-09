import { dataAdapter } from "../adapters";
import { calculateTotals, evaluateCoupon, findFreeDeliveryCampaign, type CartLine } from "@/lib/pricing";
import { getDeliveryFee, resolveZone } from "@/lib/delivery";
import { allowedNext } from "@/lib/status";
import type { Order, OrderAddress, OrderItem, OrderStatus } from "@/types";

export interface PlaceOrderInput {
  customer: Order["customer"];
  address: OrderAddress;
  items: (OrderItem & { categoryId: string })[];
  couponCode?: string | null;
}

const phoneKey = (p: string) => p.replace(/^\+?88/, "");

export const ordersService = {
  list: async () => (await dataAdapter.orders.list()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  async getById(id: string) {
    return (await dataAdapter.orders.list()).find((o) => o.id === id);
  },
  async listByPhone(phone: string) {
    return (await ordersService.list()).filter((o) => phoneKey(o.customer.phone) === phoneKey(phone));
  },

  /** Customer tracking lookup. Same generic error for every miss (no enumeration hints). */
  async track(orderNumber: string, phone: string) {
    const order = (await dataAdapter.orders.list()).find(
      (o) => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase() && phoneKey(o.customer.phone) === phoneKey(phone),
    );
    if (!order) throw new Error("We couldn't find an order with those details.");
    return order;
  },

  /**
   * Place a demo COD order: re-checks stock and coupon, prices the delivery,
   * snapshots product names and prices, then updates stock and coupon usage.
   */
  async place(input: PlaceOrderInput): Promise<Order> {
    const [products, campaigns, orders, coupons] = await Promise.all([
      dataAdapter.products.list(), dataAdapter.campaigns.list(), dataAdapter.orders.list(), dataAdapter.coupons.list(),
    ]);

    for (const item of input.items) {
      const p = products.find((x) => x.id === item.productId);
      if (!p || p.stock < item.quantity) throw new Error(`Sorry, ${item.name} doesn't have enough stock.`);
    }

    const lines: CartLine[] = input.items.map((i) => ({
      productId: i.productId, categoryId: i.categoryId, unitPrice: i.unitPrice, quantity: i.quantity,
    }));

    let couponDiscount = 0;
    let appliedCode: string | null = null;
    if (input.couponCode) {
      const coupon = coupons.find((c) => c.code.toLowerCase() === input.couponCode!.toLowerCase());
      const result = evaluateCoupon(coupon, lines);
      if (!result.ok) throw new Error(result.error);
      couponDiscount = result.discount;
      appliedCode = result.coupon.code;
      await dataAdapter.coupons.upsert({ ...result.coupon, usedCount: result.coupon.usedCount + 1 });
    }

    const zone = resolveZone(input.address.districtId, input.address.upazilaId);
    const totals = calculateTotals({
      lines, couponDiscount, deliveryFee: getDeliveryFee(zone),
      freeDelivery: Boolean(findFreeDeliveryCampaign(campaigns, lines)),
    });

    // Reduce stock.
    for (const item of input.items) {
      const p = products.find((x) => x.id === item.productId)!;
      await dataAdapter.products.upsert({ ...p, stock: p.stock - item.quantity, sold: p.sold + item.quantity });
    }

    const now = new Date();
    const day = now.toISOString().slice(0, 10).replace(/-/g, "");
    const todays = orders.filter((o) => o.orderNumber.startsWith(`NB-${day}`)).length + 1;
    const order: Order = {
      id: `ord-${Date.now()}`, orderNumber: `NB-${day}-${String(todays).padStart(4, "0")}`,
      customer: input.customer, address: input.address,
      items: input.items.map(({ categoryId: _c, ...rest }) => rest),
      ...totals, couponCode: appliedCode, paymentMethod: "cod", zone, status: "order_placed",
      statusHistory: [{ status: "order_placed", at: now.toISOString(), actor: "customer" }],
      notes: [], createdAt: now.toISOString(),
    };
    return dataAdapter.orders.upsert(order);
  },

  /** Move an order to a new status. Cancelling puts the items back in stock. */
  async updateStatus(orderId: string, status: OrderStatus, actor = "admin", note?: string) {
    const order = await ordersService.getById(orderId);
    if (!order) throw new Error("Order not found.");
    if (!allowedNext(order.status).includes(status)) throw new Error("That status change isn't allowed.");

    if (status === "cancelled") {
      const products = await dataAdapter.products.list();
      for (const item of order.items) {
        const p = products.find((x) => x.id === item.productId);
        if (p) await dataAdapter.products.upsert({ ...p, stock: p.stock + item.quantity });
      }
    }
    if (status === "cancelled" && order.couponCode) {
      const coupons = await dataAdapter.coupons.list();
      const coupon = coupons.find((c) => c.code === order.couponCode);
      if (coupon) await dataAdapter.coupons.upsert({ ...coupon, usedCount: Math.max(0, coupon.usedCount - 1) });
    }
    return dataAdapter.orders.upsert({
      ...order, status,
      statusHistory: [...order.statusHistory, { status, at: new Date().toISOString(), actor, note }],
    });
  },

  async addNote(orderId: string, note: string) {
    const order = await ordersService.getById(orderId);
    if (order) await dataAdapter.orders.upsert({ ...order, notes: [...order.notes, note] });
  },
};
