"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/common/ProductImage";
import { Reveal } from "@/components/common/Reveal";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Stars";
import { useProducts } from "@/hooks/useCatalog";
import { cn, discountPercent } from "@/lib/format";
import { stripHtml } from "@/lib/sanitize";
import type { Product } from "@/types";

/**
 * Three hand-picked products in tall arches, staggered like a gallery wall.
 * Uses your Featured products first (set the "Featured" switch in Admin > Products).
 */
export function ProductSpotlight({ initial }: { initial: Product[] }) {
  const { data: products = [] } = useProducts(initial);
  const picks = [...products.filter((p) => p.isFeatured), ...products.filter((p) => !p.isFeatured)].slice(0, 3);
  if (picks.length < 2) return null;
  const lift = ["md:mt-0", "md:mt-20", "md:mt-8"];

  return (
    <section className="relative overflow-hidden bg-secondary">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-6 select-none text-center font-heading font-extrabold leading-none text-foreground/[0.045]" style={{ fontSize: "clamp(6rem, 21vw, 19rem)" }}>Spotlight</span>

      <div className="section container-page relative">
        <Reveal className="grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="display text-[clamp(2.4rem,5.5vw,4.5rem)]">In the <span className="text-accent">spotlight</span></h2>
          <div className="md:justify-self-end md:text-right">
            <p className="max-w-sm text-muted md:ml-auto">Three pieces we would put in your hands first.</p>
            <Link href="/shop" className="link-underline mt-3 inline-block py-1 text-sm font-semibold">See the full collection</Link>
          </div>
        </Reveal>

        <Reveal stagger className="mt-16 grid gap-x-8 gap-y-14 md:grid-cols-3 md:items-start">
          {picks.map((p, i) => {
            const off = discountPercent(p.price, p.salePrice);
            return (
              <article key={p.id} className={cn("group", lift[i])}>
                <Link href={`/product/${p.slug}`} aria-label={p.name}
                  className="relative block aspect-[3/4] overflow-hidden rounded-b-[2rem] rounded-t-[999px] bg-background shadow-[0_30px_60px_-35px_rgb(0_0_0/0.4)] transition-[border-radius,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:rounded-t-[5rem]">
                  <span className="zoom-surface absolute inset-0"><ProductImage src={p.images[0] ?? ""} alt={p.name} sizes="(min-width:768px) 30vw, 100vw" /></span>
                  <span className="absolute left-1/2 top-7 -translate-x-1/2 rounded-full bg-background/90 px-3 py-1 font-heading text-xs font-bold backdrop-blur">0{i + 1}</span>
                  {off > 0 && <span className="absolute bottom-5 left-5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">-{off}%</span>}
                </Link>

                <div className="mt-6 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-heading text-xl font-bold leading-tight">{p.name}</h3>
                    <p className="mt-1 line-clamp-1 text-sm text-muted">{stripHtml(p.description)}</p>
                    <div className="mt-3 flex items-center gap-3"><Price price={p.price} salePrice={p.salePrice} /><span className="flex items-center gap-1 text-xs text-muted"><Stars rating={p.rating} size={12} /></span></div>
                  </div>
                  <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={19} /></Link>
                </div>
              </article>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}