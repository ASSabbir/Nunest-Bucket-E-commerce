import { dataAdapter } from "../adapters";
import { evaluateCoupon, type CartLine, type CouponResult } from "@/lib/pricing";
import type { Coupon } from "@/types";

export const couponsService = {
  list: () => dataAdapter.coupons.list(),
  save: (c: Coupon) => dataAdapter.coupons.upsert(c),
  remove: (id: string) => dataAdapter.coupons.remove(id),

  /** Always validated here (not in components), even with dummy data. */
  async validate(code: string, lines: CartLine[]): Promise<CouponResult> {
    const coupons = await dataAdapter.coupons.list();
    const coupon = coupons.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
    return evaluateCoupon(coupon, lines);
  },
};
