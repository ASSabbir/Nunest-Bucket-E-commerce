import type { Campaign, Coupon } from "@/types";

/** The minimum a cart line must tell the pricing rules. */
export interface CartLine { productId: string; categoryId: string; unitPrice: number; quantity: number }

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number }
  | { ok: false; error: string };

export interface Totals {
  subtotal: number; couponDiscount: number; deliveryFee: number;
  freeDeliveryDiscount: number; total: number;
}

/** Sale price when set (and lower), otherwise the regular price. */
export const unitPrice = (p: { price: number; salePrice?: number }) =>
  p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;

export const lineTotal = (l: CartLine) => l.unitPrice * l.quantity;
export const getSubtotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + lineTotal(l), 0);

/** True when `now` is inside the start/end dates (end date is inclusive). */
export const isWithin = (start: string, end: string, now = new Date()) =>
  now >= new Date(`${start}T00:00:00`) && now <= new Date(`${end}T23:59:59`);

/**
 * Coupon checks in the order the SRS defines (BR-CPN). The first failing check
 * returns a friendly message. Pure function: easy to unit test.
 */
export function evaluateCoupon(
  coupon: Coupon | undefined, lines: CartLine[], now = new Date(),
): CouponResult {
  if (!coupon) return { ok: false, error: "That coupon code doesn't exist." };
  if (!coupon.active) return { ok: false, error: "This coupon is not active." };
  if (!isWithin(coupon.startDate, coupon.endDate, now)) return { ok: false, error: "This coupon has expired." };
  if (coupon.usedCount >= coupon.usageLimit) return { ok: false, error: "This coupon has reached its usage limit." };

  const subtotal = getSubtotal(lines);
  if (subtotal < coupon.minimumOrder) {
    return { ok: false, error: `Spend ৳${coupon.minimumOrder} or more to use this coupon.` };
  }

  const { productIds, categoryIds } = coupon.restrictions ?? {};
  const restricted = Boolean(productIds?.length || categoryIds?.length);
  const eligible = restricted
    ? lines.filter((l) => productIds?.includes(l.productId) || categoryIds?.includes(l.categoryId))
    : lines;
  const eligibleSubtotal = getSubtotal(eligible);
  if (eligibleSubtotal === 0) return { ok: false, error: "This coupon doesn't apply to the items in your cart." };

  let discount = coupon.type === "percentage" ? (eligibleSubtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maximumDiscount > 0) discount = Math.min(discount, coupon.maximumDiscount);
  discount = Math.min(Math.round(discount), eligibleSubtotal); // never more than what it applies to
  return { ok: true, coupon, discount };
}

/** First active, in-window campaign that includes a cart product and whose minimum is met. */
export function findFreeDeliveryCampaign(
  campaigns: Campaign[], lines: CartLine[], now = new Date(),
): Campaign | undefined {
  // Recommended default: minimum is tested against the subtotal BEFORE the coupon.
  const subtotal = getSubtotal(lines);
  return campaigns.find(
    (c) =>
      c.active && isWithin(c.startDate, c.endDate, now) &&
      subtotal >= c.minimumOrderAmount &&
      lines.some((l) => c.productIds.includes(l.productId)),
  );
}

/** The one place order totals are computed (BR-PRICE). Never do this math in components. */
export function calculateTotals(input: {
  lines: CartLine[]; couponDiscount: number; deliveryFee: number; freeDelivery: boolean;
}): Totals {
  const subtotal = getSubtotal(input.lines);
  const couponDiscount = Math.min(input.couponDiscount, subtotal);
  const freeDeliveryDiscount = input.freeDelivery ? input.deliveryFee : 0; // whole order ships free
  return {
    subtotal, couponDiscount, deliveryFee: input.deliveryFee, freeDeliveryDiscount,
    total: subtotal - couponDiscount + input.deliveryFee - freeDeliveryDiscount,
  };
}
