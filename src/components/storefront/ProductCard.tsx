"use client";
import { Eye, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/common/ProductImage";
import { Modal } from "@/components/ui/Modal";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Stars";
import { discountPercent } from "@/lib/format";
import { stripHtml } from "@/lib/sanitize";
import { useCart } from "@/store/cart";
import type { Product } from "@/types";
import { ProductPurchase } from "./ProductPurchase";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const addToCart = useCart((s) => s.add);
  const [quickView, setQuickView] = useState(false);
  const off = discountPercent(product.price, product.salePrice);
  const soldOut = product.stock <= 0;
  // Products with real choices (size, colour...) open Quick view; single-option products add straight away.
  const needsChoice = product.variants.some((g) => g.options.length > 1);

  const quickAdd = () => {
    if (needsChoice) return setQuickView(true);
    addToCart(product, 1, Object.fromEntries(product.variants.map((g) => [g.name, g.options[0]])));
  };

  return (
    <article className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">
        <Link href={`/product/${product.slug}`} aria-label={product.name} className="absolute inset-0">
          <span className="zoom-surface absolute inset-0"><ProductImage src={product.images[0]} alt={product.name} priority={priority} /></span>
          {/* second image fades in on hover (desktop) */}
          {product.images[1] && (
            <span className="absolute inset-0 hidden opacity-0 transition-opacity duration-500 md:block md:group-hover:opacity-100"><ProductImage src={product.images[1]} alt="" /></span>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {off > 0 && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground">-{off}%</span>}
          {product.isNewArrival && <span className="rounded-full bg-background px-2.5 py-1 text-[11px] font-bold">New</span>}
          {soldOut && <span className="rounded-full bg-danger px-2.5 py-1 text-[11px] font-bold text-white">Sold out</span>}
        </div>
        <WishlistButton productId={product.id} className="absolute right-3 top-3" />

        {/* desktop: bar slides up on hover. touch: always-visible round button */}
        <div className="absolute inset-x-3 bottom-3 hidden gap-2 translate-y-3 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
          <button onClick={quickAdd} disabled={soldOut} className="btn-primary btn-sm flex-1"><ShoppingBag size={14} />{soldOut ? "Sold out" : "Add to bag"}</button>
          <button onClick={() => setQuickView(true)} aria-label={`Quick view ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full bg-background shadow-md transition-transform duration-300 hover:scale-110"><Eye size={16} /></button>
        </div>
        <button onClick={quickAdd} disabled={soldOut} aria-label={`Add ${product.name} to bag`} className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-90 disabled:opacity-40 md:hidden"><Plus size={18} /></button>
      </div>

      <div className="mt-4 space-y-1.5">
        <Link href={`/product/${product.slug}`} className="link-underline line-clamp-1 text-[15px] font-semibold">{product.name}</Link>
        <Price price={product.price} salePrice={product.salePrice} />
        <div className="flex items-center gap-1.5 text-xs text-muted"><Stars rating={product.rating} size={12} />({product.reviews.length})</div>
      </div>

      <Modal open={quickView} onClose={() => setQuickView(false)} title={product.name} wide>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary"><ProductImage src={product.images[0]} alt={product.name} sizes="400px" /></div>
          <div className="space-y-4">
            <Price price={product.price} salePrice={product.salePrice} size="lg" />
            <p className="line-clamp-4 text-sm text-muted">{stripHtml(product.description)}</p>
            <ProductPurchase product={product} onAdded={() => setQuickView(false)} />
            <Link href={`/product/${product.slug}`} className="link-underline inline-block text-sm font-medium">View full details</Link>
          </div>
        </div>
      </Modal>
    </article>
  );
}
