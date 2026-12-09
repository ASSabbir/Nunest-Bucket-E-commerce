import { describe, expect, it } from "vitest";
import { resolveZone } from "../delivery";
import { calculateTotals, evaluateCoupon, findFreeDeliveryCampaign, type CartLine } from "../pricing";
import type { Campaign, Coupon } from "@/types";

const lines: CartLine[] = [{ productId: "p1", categoryId: "c1", unitPrice: 300, quantity: 2 }];
const coupon: Coupon = {
  id: "c", code: "TEN", type: "percentage", value: 10, minimumOrder: 500, maximumDiscount: 50, usageLimit: 5, usedCount: 0,
  startDate: "2026-01-01", endDate: "2030-01-01", active: true,
};

describe("delivery zones", () => {
  it("maps areas explicitly", () => {
    expect(resolveZone("dhaka", "dhanmondi")).toBe("inside_dhaka");
    expect(resolveZone("dhaka", "savar")).toBe("dhaka_suburban");
    expect(resolveZone("dhaka", "dohar")).toBe("outside_dhaka"); // same district, different fee
    expect(resolveZone("sylhet", "sylhet-sadar")).toBe("outside_dhaka");
  });
});

describe("coupons", () => {
  it("caps the discount", () => expect(evaluateCoupon(coupon, lines)).toMatchObject({ ok: true, discount: 50 }));
  it("rejects expired, inactive, used-up and low carts", () => {
    expect(evaluateCoupon({ ...coupon, endDate: "2026-02-01" }, lines)).toMatchObject({ ok: false });
    expect(evaluateCoupon({ ...coupon, active: false }, lines)).toMatchObject({ ok: false });
    expect(evaluateCoupon({ ...coupon, usedCount: 5 }, lines)).toMatchObject({ ok: false });
    expect(evaluateCoupon({ ...coupon, minimumOrder: 900 }, lines)).toMatchObject({ ok: false });
  });
  it("respects category restrictions", () => {
    expect(evaluateCoupon({ ...coupon, restrictions: { categoryIds: ["other"] } }, lines)).toMatchObject({ ok: false });
  });
});

describe("totals", () => {
  const campaign: Campaign = { id: "x", title: "Free", productIds: ["p1"], minimumOrderAmount: 0, startDate: "2026-01-01", endDate: "2030-01-01", active: true };
  it("adds delivery and subtracts coupon", () => {
    expect(calculateTotals({ lines, couponDiscount: 50, deliveryFee: 70, freeDelivery: false }).total).toBe(620);
  });
  it("free delivery removes the fee", () => {
    expect(findFreeDeliveryCampaign([campaign], lines)).toBeDefined();
    expect(calculateTotals({ lines, couponDiscount: 0, deliveryFee: 70, freeDelivery: true }).total).toBe(600);
  });
});

// Every area in delivery-areas.json must exist in the location data (catches typos in the client's list).
import areas from "../../config/delivery-areas.json";
import locations from "../../data/locations/bangladesh.json";

describe("delivery-areas.json", () => {
  it("only references real districts and upazilas", () => {
    const keys = [...areas.inside_dhaka, ...areas.dhaka_suburban];
    const missing = keys.filter((k) => {
      const [district, upazila] = k.split("/");
      return !(locations.upazilas as Record<string, { id: string }[]>)[district]?.some((u) => u.id === upazila);
    });
    expect(missing.length).toBe(0);
  });
});
