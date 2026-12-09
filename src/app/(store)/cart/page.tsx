"use client";
import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/common/ProductImage";
import { CouponBox } from "@/components/storefront/CouponBox";
import { Steps } from "@/components/storefront/Steps";
import { OrderSummary } from "@/components/storefront/OrderSummary";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { useProducts } from "@/hooks/useCatalog";
import { useCartSummary } from "@/hooks/useCartSummary";
import { useHydrated } from "@/hooks/useHydrated";
import { useState } from "react";
import { deliveryZones } from "@/config/delivery";
import type { ZoneId } from "@/types";
import { formatTaka } from "@/lib/format";
import { useCart } from "@/store/cart";

export default function CartPage() {
  const hydrated = useHydrated();
  const { data: products = [] } = useProducts();
  const { setQuantity, setVariants, remove } = useCart();
  // Cart shows an ESTIMATE from a chosen zone; checkout prices the exact address.
  const [zone, setZone] = useState<ZoneId>("inside_dhaka");
  const summary = useCartSummary(deliveryZones[zone].charge);

  if (!hydrated) return <div className="container-page py-10"><Skeleton className="h-72" /></div>;
  if (summary.items.length === 0) {
    return <EmptyState title="Your bag is empty" text="Add something you like and it will wait for you here." href="/shop" cta="Continue shopping" />;
  }

  return (
    <div className="container-page py-10 pb-20">
      <h1 className="display text-5xl">Your bag</h1>
      <Steps current={1} />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-border">
          {summary.items.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            return (
              <li key={item.key} className="flex gap-4 py-5">
                <Link href={`/product/${item.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary sm:h-32 sm:w-28">
                  <ProductImage src={item.image} alt={item.name} sizes="112px" />
                </Link>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex justify-between gap-3">
                    <Link href={`/product/${item.slug}`} className="font-semibold hover:underline">{item.name}</Link>
                    <span className="font-semibold">{formatTaka(item.unitPrice * item.quantity)}</span>
                  </div>
                  <p className="text-sm text-muted">{formatTaka(item.unitPrice)} each</p>

                  {/* Change the selected variants right in the cart */}
                  <div className="flex flex-wrap gap-2">
                    {product?.variants.filter((g) => g.options.length > 1).map((g) => (
                      <label key={g.name} className="text-xs text-muted">
                        <span className="sr-only">{g.name}</span>
                        <select value={item.variants[g.name]} onChange={(e) => setVariants(item.key, { ...item.variants, [g.name]: e.target.value })} className="input min-h-9 py-0 text-xs">
                          {g.options.map((o) => <option key={o}>{o}</option>)}
                        </select>
                      </label>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-border">
                      <button aria-label="Decrease quantity" onClick={() => setQuantity(item.key, item.quantity - 1)} className="grid h-9 w-9 place-items-center"><Minus size={14} /></button>
                      <span className="w-7 text-center text-sm">{item.quantity}</span>
                      <button aria-label="Increase quantity" onClick={() => setQuantity(item.key, item.quantity + 1)} className="grid h-9 w-9 place-items-center"><Plus size={14} /></button>
                    </div>
                    <button onClick={() => remove(item.key)} className="flex items-center gap-1.5 text-sm text-muted hover:text-danger"><Trash2 size={15} /> Remove</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <OrderSummary s={summary} estimate>
          <div>
            <label htmlFor="zone" className="label">Delivery area</label>
            <select id="zone" className="input" value={zone} onChange={(e) => setZone(e.target.value as ZoneId)}>
              {Object.entries(deliveryZones).map(([id, z]) => <option key={id} value={id}>{z.label} ({formatTaka(z.charge)})</option>)}
            </select>
            <p className="mt-1 text-xs text-muted">Final charge is set from your exact address at checkout.</p>
          </div>
          <CouponBox summary={summary} />
          <Link href="/checkout" className="btn-primary w-full">Go to checkout</Link>
          <Link href="/shop" className="block text-center text-sm underline">Continue shopping</Link>
        </OrderSummary>
      </div>
    </div>
  );
}
