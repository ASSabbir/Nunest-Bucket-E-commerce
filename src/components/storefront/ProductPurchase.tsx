"use client";
import { Check, Minus, Plus, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCampaigns } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import { loadGsap, prefersReducedMotion } from "@/lib/motion";
import { freeDeliveryIds } from "@/lib/catalog";
import { useCart } from "@/store/cart";
import type { Product } from "@/types";

/** Variant pickers, quantity, Add to cart and Buy now. Shared by the product page and quick view. */
export function ProductPurchase({ product, onAdded }: { product: Product; onAdded?: () => void }) {
  const router = useRouter();
  const addToCart = useCart((s) => s.add);
  const { data: campaigns = [] } = useCampaigns();
  const hasFreeDelivery = freeDeliveryIds(campaigns).has(product.id);

  // Start with the first option of every variant group selected.
  const [variants, setVariants] = useState<Record<string, string>>(
    Object.fromEntries(product.variants.map((g) => [g.name, g.options[0]])),
  );
  const [quantity, setQuantity] = useState(1);
  const soldOut = product.stock <= 0;

  const add = (el?: HTMLElement | null) => {
    addToCart(product, quantity, variants);
    // Micro-animation: a quick press on the button.
    if (el && !prefersReducedMotion()) loadGsap().then((g) => g.fromTo(el, { scale: 0.95 }, { scale: 1, duration: 0.35, ease: "back.out(4)" }));
    onAdded?.();
  };

  return (
    <div className="space-y-6">
      {product.variants.map((group) => (
        <fieldset key={group.name}>
          <legend className="mb-2 text-sm font-medium">{group.name}: <span className="text-muted">{variants[group.name]}</span></legend>
          <div className="flex flex-wrap gap-2">
            {group.options.map((opt) => (
              <button
                key={opt} type="button" aria-pressed={variants[group.name] === opt}
                onClick={() => setVariants((v) => ({ ...v, [group.name]: opt }))}
                className={cn("min-h-10 min-w-12 rounded-full border px-4 text-sm transition-colors",
                  variants[group.name] === opt ? "border-foreground bg-foreground text-primary-foreground" : "border-border hover:border-foreground")}
              >{opt}</button>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="flex items-center gap-4">
        <div className="inline-flex items-center rounded-full border border-border">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-11 w-11 place-items-center"><Minus size={16} /></button>
          <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))} className="grid h-11 w-11 place-items-center"><Plus size={16} /></button>
        </div>
        <p className={cn("text-sm", soldOut ? "text-danger" : product.stock < 10 ? "text-danger" : "text-success")}>
          {soldOut ? "Sold out" : product.stock < 10 ? `Only ${product.stock} left` : "In stock"}
        </p>
      </div>

      {hasFreeDelivery && (
        <p className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5 text-sm"><Truck size={16} className="text-accent" /> Free delivery on your order with this item.</p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button disabled={soldOut} onClick={(e) => add(e.currentTarget)} className="btn-outline flex-1"><Check size={16} className="hidden" />Add to bag</button>
        <button disabled={soldOut} onClick={() => { add(); router.push("/checkout"); }} className="btn-primary flex-1">Buy now</button>
      </div>
    </div>
  );
}
