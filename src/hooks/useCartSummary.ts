"use client";
import { useQuery } from "@tanstack/react-query";
import { useCart } from "@/store/cart";
import { useCampaigns } from "./useCatalog";
import { couponsService } from "@/services/modules/coupons.service";
import { calculateTotals, findFreeDeliveryCampaign, type CartLine } from "@/lib/pricing";

/**
 * Everything the cart and checkout screens need: lines, validated coupon, free-delivery
 * campaign and totals. `deliveryFee` is null until the customer picks an address.
 */
export function useCartSummary(deliveryFee: number | null) {
  const items = useCart((s) => s.items);
  const couponCode = useCart((s) => s.couponCode);
  const { data: campaigns = [] } = useCampaigns();

  const lines: CartLine[] = items.map((i) => ({
    productId: i.productId, categoryId: i.categoryId, unitPrice: i.unitPrice, quantity: i.quantity,
  }));
  const signature = lines.map((l) => `${l.productId}x${l.quantity}`).join(",");

  const coupon = useQuery({
    queryKey: ["coupon-check", couponCode, signature],
    queryFn: () => couponsService.validate(couponCode!, lines),
    enabled: Boolean(couponCode) && lines.length > 0,
  });

  const campaign = findFreeDeliveryCampaign(campaigns, lines);
  const couponDiscount = coupon.data?.ok ? coupon.data.discount : 0;
  const totals = calculateTotals({ lines, couponDiscount, deliveryFee: deliveryFee ?? 0, freeDelivery: Boolean(campaign) });

  return {
    items, lines, campaign, couponCode, couponResult: coupon.data ?? null,
    deliveryKnown: deliveryFee !== null, ...totals,
  };
}
