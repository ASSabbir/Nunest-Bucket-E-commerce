"use client";
import { Minus, Plus, Truck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ProductImage } from "@/components/common/ProductImage";
import { useCampaigns } from "@/hooks/useCatalog";
import { useHydrated } from "@/hooks/useHydrated";
import { cn, formatTaka } from "@/lib/format";
import { findFreeDeliveryCampaign, getSubtotal } from "@/lib/pricing";
import { useCart } from "@/store/cart";

/** Slide-in bag that opens whenever something is added. */
export function CartDrawer() {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const { items, drawerOpen: open, closeDrawer, setQuantity, remove } = useCart();
  const { data: campaigns = [] } = useCampaigns();

  const lines = items.map((i) => ({ productId: i.productId, categoryId: i.categoryId, unitPrice: i.unitPrice, quantity: i.quantity }));
  const subtotal = getSubtotal(lines);
  const campaign = findFreeDeliveryCampaign(campaigns, lines);

  useEffect(() => { closeDrawer(); }, [pathname, closeDrawer]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeDrawer]);

  return (
    <>
      <div onClick={closeDrawer} aria-hidden className={cn("fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] transition-opacity duration-500", open ? "opacity-100" : "pointer-events-none opacity-0")} />
      <aside inert={!open} role="dialog" aria-modal="true" aria-label="Your bag"
        className={cn("fixed right-0 top-0 z-[71] flex h-full w-full max-w-md flex-col bg-background shadow-2xl transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]", open ? "translate-x-0" : "translate-x-full")}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <h2 className="text-xl font-extrabold">Your bag {hydrated && items.length > 0 && <span className="text-muted">({items.reduce((n, i) => n + i.quantity, 0)})</span>}</h2>
          <button onClick={closeDrawer} aria-label="Close bag" className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-secondary"><X size={20} /></button>
        </div>

        {!hydrated || items.length === 0 ? (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div><p className="font-heading text-2xl font-bold">Your bag is empty</p><p className="mt-2 text-sm text-muted">Find something you like.</p>
              <Link href="/shop" className="btn-primary mt-6">Start shopping</Link></div>
          </div>
        ) : (
          <>
            {campaign && <p className="mx-6 mt-4 flex items-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm"><Truck size={16} className="text-accent" /> Free delivery unlocked on this order.</p>}
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-6">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-5">
                  <Link href={`/product/${item.slug}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary"><ProductImage src={item.image} alt={item.name} sizes="80px" /></Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2"><Link href={`/product/${item.slug}`} className="line-clamp-1 text-sm font-semibold">{item.name}</Link>
                      <button onClick={() => remove(item.key)} aria-label={`Remove ${item.name}`} className="text-muted transition-colors hover:text-danger"><X size={16} /></button></div>
                    <p className="mt-0.5 text-xs text-muted">{Object.values(item.variants).join(" · ")}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border">
                        <button aria-label="Decrease quantity" onClick={() => setQuantity(item.key, item.quantity - 1)} className="grid h-8 w-8 place-items-center"><Minus size={13} /></button>
                        <span className="w-6 text-center text-sm">{item.quantity}</span>
                        <button aria-label="Increase quantity" onClick={() => setQuantity(item.key, item.quantity + 1)} className="grid h-8 w-8 place-items-center"><Plus size={13} /></button>
                      </div>
                      <span className="text-sm font-semibold">{formatTaka(item.unitPrice * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-border px-6 py-5">
              <div className="flex justify-between text-base font-bold"><span>Subtotal</span><span>{formatTaka(subtotal)}</span></div>
              <p className="text-xs text-muted">Delivery and coupons are calculated at checkout. Pay on delivery.</p>
              <Link href="/checkout" className="btn-primary w-full">Checkout</Link>
              <Link href="/cart" className="btn-outline w-full">View bag</Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
