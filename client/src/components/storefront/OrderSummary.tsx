import { Truck } from "lucide-react";
import { formatTaka } from "@/lib/format";
import type { useCartSummary } from "@/hooks/useCartSummary";

type Summary = ReturnType<typeof useCartSummary>;

/** Totals box used on both the cart and checkout screens. */
export function OrderSummary({ s, children, estimate }: { s: Summary; children?: React.ReactNode; estimate?: boolean }) {
  const row = "flex justify-between text-sm";
  return (
    <aside className="card h-fit space-y-4 p-5 sm:p-6" aria-label="Order summary">
      <h2 className="text-lg font-bold">Order summary</h2>
      <div className="space-y-2.5">
        <div className={row}><span className="text-muted">Subtotal</span><span>{formatTaka(s.subtotal)}</span></div>
        {s.couponDiscount > 0 && <div className={row}><span className="text-muted">Coupon ({s.couponCode})</span><span className="text-success">-{formatTaka(s.couponDiscount)}</span></div>}
        <div className={row}>
          <span className="text-muted">{estimate ? "Delivery (estimate)" : "Delivery"}</span>
          <span>{s.deliveryKnown ? formatTaka(s.deliveryFee) : "Calculated at checkout"}</span>
        </div>
        {s.freeDeliveryDiscount > 0 && <div className={row}><span className="text-muted">Free delivery</span><span className="text-success">-{formatTaka(s.freeDeliveryDiscount)}</span></div>}
      </div>
      {s.campaign && (
        <p className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-xs"><Truck size={14} className="text-accent" /> {s.campaign.title} applies to this order.</p>
      )}
      <div className="flex justify-between border-t border-border pt-4 text-base font-bold">
        <span>{s.deliveryKnown && !estimate ? "Total to pay" : "Estimated total"}</span><span>{formatTaka(s.total)}</span>
      </div>
      <p className="text-xs text-muted">Pay with cash when your parcel arrives.</p>
      {children}
    </aside>
  );
}
