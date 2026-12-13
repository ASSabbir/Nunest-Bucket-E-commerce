import { dataAdapter } from "../adapters";
import { apiClient, ApiError } from "../api";
import type { CartLine, CouponResult } from "@/lib/pricing";
import type { Coupon } from "@/types";

export const couponsService = {
  // Admin panel
  list: () => dataAdapter.coupons.list(),
  save: (c: Coupon) => dataAdapter.coupons.upsert(c),
  remove: (id: string) => dataAdapter.coupons.remove(id),

  /** Storefront "Apply" button: the server checks the code against the real prices. */
  async validate(code: string, lines: CartLine[]): Promise<CouponResult> {
    try {
      const { data } = await apiClient.post<{ code: string; type: "fixed" | "percentage"; discount: number }>("/coupons/validate", {
        code, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      });
      return { ok: true, discount: data.discount, coupon: { code: data.code, type: data.type } as Coupon };
    } catch (e) {
      return { ok: false, error: e instanceof ApiError ? e.message : "Could not check that coupon." };
    }
  },
};