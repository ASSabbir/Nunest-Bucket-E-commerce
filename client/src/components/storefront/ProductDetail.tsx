"use client";
import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/common/ProductImage";
import { RichText } from "@/components/common/RichText";
import { Price } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/States";
import { Stars } from "@/components/ui/Stars";
import { useCategories, useProducts } from "@/hooks/useCatalog";
import { cn, formatDate } from "@/lib/format";
import type { Category, Product } from "@/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { ProductGrid } from "./ProductGrid";
import { ProductPurchase } from "./ProductPurchase";
import { WishlistButton } from "./WishlistButton";

export function ProductDetail({ slug, initialProducts, initialCategories }: {
  slug: string; initialProducts: Product[]; initialCategories: Category[];
}) {
  const { data: products = [], isLoading } = useProducts(initialProducts);
  const { data: categories = [] } = useCategories(initialCategories);
  const [active, setActive] = useState(0);

  const product = products.find((p) => p.slug === slug);
  if (!product) {
    return isLoading ? <div className="container-page py-10"><Skeleton className="h-96" /></div> : (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl font-extrabold">Product not found</h1>
        <p className="mt-2 text-muted">It may have been removed or unpublished.</p>
        <Link href="/shop" className="btn-primary mt-6">Back to shop</Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const related = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);

  return (
    <div className="container-page pb-20">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: category?.name ?? "Shop", href: category ? `/category/${category.slug}` : "/shop" }, { label: product.name }]} />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary">
            <ProductImage src={product.images[active] ?? ""} alt={product.name} priority sizes="(min-width:1024px) 50vw, 100vw" />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {product.images.map((img, i) => (
                <button key={i} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === active}
                  className={cn("relative h-20 w-20 overflow-hidden rounded-lg border-2", i === active ? "border-foreground" : "border-transparent")}>
                  <ProductImage src={img} alt="" sizes="80px" />
                </button>
              ))}
            </div>
          )}
          {product.videos.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {product.videos.map((v) => <video key={v} src={v} controls preload="none" className="aspect-video w-full rounded-xl bg-black" />)}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-6">
          <div>
            <h1 className="display text-[clamp(2.2rem,4.5vw,3.6rem)]">{product.name}</h1>
            <div className="mt-3 flex items-center gap-2 text-sm text-muted"><Stars rating={product.rating} /> {product.rating} ({product.reviews.length} reviews, demo)</div>
          </div>
          <Price price={product.price} salePrice={product.salePrice} size="lg" />
          <RichText html={product.description} className="max-w-prose text-muted" />
          <ProductPurchase product={product} />
          <div className="flex items-center gap-3 text-sm"><WishlistButton productId={product.id} className="border border-border" /> Save for later</div>

          <details className="card px-4 py-3" open>
            <summary className="cursor-pointer font-semibold">Specifications</summary>
            <dl className="mt-3 space-y-2 text-sm">
              {product.specifications.map((s) => (
                <div key={s.label} className="flex justify-between gap-4 border-b border-border pb-2 last:border-0"><dt className="text-muted">{s.label}</dt><dd>{s.value}</dd></div>
              ))}
            </dl>
          </details>
          <details className="card px-4 py-3">
            <summary className="cursor-pointer font-semibold">Delivery and payment</summary>
            <p className="mt-3 text-sm text-muted">Cash on delivery across Bangladesh. Delivery is ৳70 inside Dhaka, ৳110 in Dhaka suburbs and ৳120 elsewhere.</p>
          </details>
        </div>
      </div>

      {/* Reviews (demo data) */}
      <section className="mt-20" aria-labelledby="reviews">
        <h2 id="reviews" className="text-2xl font-extrabold">Customer reviews</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {product.reviews.map((r) => (
            <li key={r.id} className="card p-5">
              <div className="flex items-center justify-between"><span className="font-semibold">{r.author}</span><Stars rating={r.rating} size={13} /></div>
              <p className="mt-2 text-sm text-muted">{r.comment}</p>
              <p className="mt-3 text-xs text-muted">{formatDate(r.date)}</p>
            </li>
          ))}
        </ul>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 text-2xl font-extrabold">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
