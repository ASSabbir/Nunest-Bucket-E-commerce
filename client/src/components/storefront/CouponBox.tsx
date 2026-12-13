"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useCartSummary } from "@/hooks/useCartSummary";
import { couponsService } from "@/services/modules/coupons.service";
import { useCart } from "@/store/cart";

/** Apply / remove a coupon. Validation happens in couponsService, not here. */
export function CouponBox({ summary }: { summary: ReturnType<typeof useCartSummary> }) {
  const setCoupon = useCart((s) => s.setCoupon);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    const result = await couponsService.validate(code, summary.lines);
    setBusy(false);
    if (!result.ok) return toast.error(result.error);
    setCoupon(result.coupon.code);
    setCode("");
    toast.success(`Coupon applied: you save ৳${result.discount}`);
  };

  if (summary.couponCode) {
    const failed = summary.couponResult && !summary.couponResult.ok ? summary.couponResult.error : null;
    return (
      <div className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2.5 text-sm">
        <span>{failed ? <span className="text-danger">{summary.couponCode}: {failed}</span> : <>Coupon <b>{summary.couponCode}</b> applied</>}</span>
        <button onClick={() => setCoupon(null)} aria-label="Remove coupon"><X size={16} /></button>
      </div>
    );
  }
  return (
    <form onSubmit={apply} className="flex gap-2">
      <label htmlFor="coupon" className="sr-only">Coupon code</label>
      <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" className="input uppercase placeholder:normal-case" />
      <button className="btn-outline" disabled={busy}>Apply</button>
    </form>
  );
}
