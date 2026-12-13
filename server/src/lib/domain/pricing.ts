import { isWithin } from "./time";

export interface CartLine { productId: string; categoryId: string; unitPrice: number; quantity: number }
export interface CouponRow {
  id: string; code: string; type: string; value: number; minimumOrder: number; maximumDiscount: number;
  usageLimit: number; usedCount: number; startDate: string; endDate: string; active: boolean;
  restrictions: { productIds?: string[]; categoryIds?: string[] } | null;
}
export interface CampaignRow { id: string; productIds: string[]; minimumOrderAmount: number; startDate: string; endDate: string; active: boolean }

export type CouponResult = { ok: true; coupon: CouponRow; discount: number } | { ok: false; error: string };
export interface Totals { subtotal: number; couponDiscount: number; deliveryFee: number; freeDeliveryDiscount: number; total: number }

export const unitPriceOf = (p: { price: number; salePrice: number | null }) =>
  p.salePrice != null && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;

export const getSubtotal = (lines: CartLine[]) => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

/** Coupon rules (same order as the storefront). The first failing check returns a friendly message. */
export function evaluateCoupon(coupon: CouponRow | undefined, lines: CartLine[], now = new Date()): CouponResult {
  if (!coupon) return { ok: false, error: "That coupon code doesn't exist." };
  if (!coupon.active) return { ok: false, error: "This coupon is not active." };
  if (!isWithin(coupon.startDate, coupon.endDate, now)) return { ok: false, error: "This coupon has expired." };
  if (coupon.usedCount >= coupon.usageLimit) return { ok: false, error: "This coupon has reached its usage limit." };

  const subtotal = getSubtotal(lines);
  if (subtotal < coupon.minimumOrder) return { ok: false, error: `Spend ৳${coupon.minimumOrder} or more to use this coupon.` };

  const { productIds, categoryIds } = coupon.restrictions ?? {};
  const restricted = Boolean(productIds?.length || categoryIds?.length);
  const eligible = restricted ? lines.filter((l) => productIds?.includes(l.productId) || categoryIds?.includes(l.categoryId)) : lines;
  const eligibleSubtotal = getSubtotal(eligible);
  if (eligibleSubtotal === 0) return { ok: false, error: "This coupon doesn't apply to the items in your cart." };

  let discount = coupon.type === "percentage" ? (eligibleSubtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maximumDiscount > 0) discount = Math.min(discount, coupon.maximumDiscount);
  discount = Math.min(Math.round(discount), eligibleSubtotal);
  return { ok: true, coupon, discount };
}

/** First active, in-window campaign that includes a cart product and whose minimum is met. */
export function findFreeDeliveryCampaign(campaigns: CampaignRow[], lines: CartLine[], now = new Date()) {
  const subtotal = getSubtotal(lines);
  return campaigns.find((c) => c.active && isWithin(c.startDate, c.endDate, now) && subtotal >= c.minimumOrderAmount && lines.some((l) => c.productIds.includes(l.productId)));
}

/** The one place order totals are computed. */
export function calculateTotals(input: { lines: CartLine[]; couponDiscount: number; deliveryFee: number; freeDelivery: boolean }): Totals {
  const subtotal = getSubtotal(input.lines);
  const couponDiscount = Math.min(input.couponDiscount, subtotal);
  const freeDeliveryDiscount = input.freeDelivery ? input.deliveryFee : 0;
  return { subtotal, couponDiscount, deliveryFee: input.deliveryFee, freeDeliveryDiscount, total: subtotal - couponDiscount + input.deliveryFee - freeDeliveryDiscount };
}
