import { describe, expect, it } from "vitest";
import { allowedNext } from "@/lib/domain/status";
import { calculateTotals, evaluateCoupon, type CouponRow } from "@/lib/domain/pricing";
import { isValidPhone, normalisePhone } from "@/lib/domain/phone";
import { sniffImage } from "@/lib/integrations/storage";
import { base32Decode, hotp, verifyTotp } from "@/lib/security/totp";
import { assertStrongPassword, hashPassword, verifyPassword } from "@/lib/security/password";
import { decrypt, encrypt } from "@/lib/security/crypto";
import { cleanHtml } from "@/lib/domain/sanitize";

const coupon = (o: Partial<CouponRow> = {}): CouponRow => ({ id: "cpn-1", code: "T", type: "percentage", value: 10, minimumOrder: 500, maximumDiscount: 0, usageLimit: 5, usedCount: 0, startDate: "2020-01-01", endDate: "2099-12-31", active: true, restrictions: null, ...o });
const lines = [{ productId: "p1", categoryId: "c1", unitPrice: 400, quantity: 2 }];

describe("TOTP (RFC 6238)", () => {
  it("matches the official test vector", () => {
    // RFC 6238 appendix B: secret "12345678901234567890", T=59s -> 94287082 (8 digits) -> 287082 (6 digits)
    expect(hotp(Buffer.from("12345678901234567890"), Math.floor(59 / 30))).toBe("287082");
  });
  it("accepts the current code and rejects a wrong one", () => {
    const secret = "JBSWY3DPEHPK3PXP", now = 1_700_000_000_000;
    const code = hotp(base32Decode(secret), Math.floor(now / 30000));
    expect(verifyTotp(secret, code, now)).not.toBeNull();
    expect(verifyTotp(secret, "000000", now)).toBeNull();
    expect(verifyTotp(secret, code, now + 5 * 60_000)).toBeNull();
  });
});

describe("coupons and totals", () => {
  it("percentage discount", () => expect(evaluateCoupon(coupon(), lines)).toMatchObject({ ok: true, discount: 80 }));
  it("respects the maximum discount", () => expect(evaluateCoupon(coupon({ maximumDiscount: 50 }), lines)).toMatchObject({ discount: 50 }));
  it("rejects below minimum order", () => expect(evaluateCoupon(coupon({ minimumOrder: 5000 }), lines).ok).toBe(false));
  it("rejects expired, inactive and used-up coupons", () => {
    expect(evaluateCoupon(coupon({ endDate: "2020-12-31" }), lines).ok).toBe(false);
    expect(evaluateCoupon(coupon({ active: false }), lines).ok).toBe(false);
    expect(evaluateCoupon(coupon({ usedCount: 5 }), lines).ok).toBe(false);
  });
  it("category restriction only counts eligible items", () => {
    expect(evaluateCoupon(coupon({ restrictions: { categoryIds: ["other"] } }), lines).ok).toBe(false);
    expect(evaluateCoupon(coupon({ restrictions: { categoryIds: ["c1"] } }), lines).ok).toBe(true);
  });
  it("totals", () => {
    expect(calculateTotals({ lines, couponDiscount: 80, deliveryFee: 70, freeDelivery: false }).total).toBe(790);
    expect(calculateTotals({ lines, couponDiscount: 0, deliveryFee: 70, freeDelivery: true }).total).toBe(800);
    expect(calculateTotals({ lines, couponDiscount: 99999, deliveryFee: 0, freeDelivery: false }).total).toBe(0);
  });
});

describe("order status rules", () => {
  it("moves one step at a time", () => expect(allowedNext("order_placed")).toEqual(["order_confirmed", "cancelled"]));
  it("cannot cancel after shipping, can return", () => { expect(allowedNext("shipped")).toContain("returned"); expect(allowedNext("shipped")).not.toContain("cancelled"); });
  it("final states are final", () => { expect(allowedNext("cancelled")).toEqual([]); expect(allowedNext("returned")).toEqual([]); });
});

describe("phone numbers", () => {
  it("accepts Bangladesh mobiles in common formats", () => {
    for (const p of ["01712345678", "+8801712345678", "8801712345678", "017-1234 5678"]) expect(isValidPhone(p)).toBe(true);
    expect(normalisePhone("+8801712345678")).toBe("01712345678");
  });
  it("rejects bad numbers", () => { for (const p of ["12345", "02712345678", "0171234567", "abc"]) expect(isValidPhone(p)).toBe(false); });
});

describe("uploads", () => {
  it("recognises real images by their bytes", () => {
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(20).fill(0)]))?.ext).toBe("jpg");
    expect(sniffImage(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]))?.ext).toBe("png");
  });
  it("refuses scripts, SVG and HTML pretending to be images", () => {
    for (const s of ["<?php echo 1; ?>          ", "<svg xmlns='http://www.w3.org/2000/svg'><script>1</script></svg>", "<html><script>alert(1)</script></html>"]) expect(sniffImage(Buffer.from(s))).toBeNull();
  });
});

describe("passwords and encryption", () => {
  it("hashes with argon2id and verifies", async () => {
    const h = await hashPassword("a-long-unusual-passphrase");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(h, "a-long-unusual-passphrase")).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
  });
  it("enforces admin password strength", () => {
    expect(() => assertStrongPassword("short")).toThrow();
    expect(() => assertStrongPassword("aaaaaaaaaaaaaaaa")).toThrow();
    expect(() => assertStrongPassword("Correct-Horse-Battery-9")).not.toThrow();
  });
  it("encrypts and detects tampering", () => {
    const c = encrypt("JBSWY3DPEHPK3PXP");
    expect(decrypt(c)).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decrypt(c.slice(0, -2) + "xx")).toThrow();
  });
});

describe("html sanitising", () => {
  it("removes scripts and event handlers, keeps formatting", () => {
    const out = cleanHtml('<p onclick="x()">Hi <strong>there</strong></p><script>alert(1)</script><a href="javascript:alert(1)">x</a>');
    expect(out).toContain("<strong>there</strong>");
    expect(out).not.toMatch(/script|onclick|javascript:/i);
  });
});
