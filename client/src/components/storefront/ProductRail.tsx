"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { ProductGridSkeleton } from "@/components/ui/States";
import { useProducts } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import type { Product } from "@/types";

// Swiper loads in its own chunk, so it never delays the first paint.
const ProductSlider = dynamic(() => import("./ProductSlider"), { loading: () => <ProductGridSkeleton count={4} /> });

const rails = {
  featured: { title: "Featured", filter: (p: Product) => p.isFeatured, href: "/shop" },
  bestSellers: { title: "Best sellers", filter: (p: Product) => p.isBestSeller, href: "/shop?bestSeller=1&sort=popular" },
  newArrivals: { title: "New arrivals", filter: (p: Product) => p.isNewArrival, href: "/shop?sort=latest" },
} as const;

export function ProductRail({ kind, initial, tinted }: { kind: keyof typeof rails; initial: Product[]; tinted?: boolean }) {
  const { data: products = [], synced } = useProducts(initial);
  const rail = rails[kind];
  const items = products.filter(rail.filter).slice(0, 8);
  if (!items.length) return null;

  return (
    <section className={cn("transition-opacity duration-500", tinted && "bg-secondary", synced ? "opacity-100" : "opacity-0")}>
      <div className="section container-page">
        <Reveal className="mb-10 flex items-end justify-between gap-6">
          <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">{rail.title}</h2>
          <Link href={rail.href} className="link-underline py-1 text-sm font-semibold">View all</Link>
        </Reveal>
        <Reveal><ProductSlider products={items} /></Reveal>
      </div>
    </section>
  );
}