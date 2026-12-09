"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { parseArt } from "@/components/common/ProductArt";
import { ProductImage } from "@/components/common/ProductImage";
import { Reveal } from "@/components/common/Reveal";
import { useCategories, useProducts } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import type { Category, Product } from "@/types";

/** Typographic category tiles. When a category gets a real photo, the photo fills the tile. */
export function CategoryGrid({ initialCategories, initialProducts }: { initialCategories: Category[]; initialProducts: Product[] }) {
  const { data: categories = [] } = useCategories(initialCategories);
  const { data: products = [] } = useProducts(initialProducts);

  return (
    <section className="section container-page">
      <Reveal className="mb-10 flex items-end justify-between gap-6">
        <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">Shop by category</h2>
        <Link href="/categories" className="link-underline hidden py-1 text-sm font-semibold sm:block">All categories</Link>
      </Reveal>

      <Reveal stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
        {categories.map((c, i) => {
          const photo = !c.image.startsWith("art:");
          const count = products.filter((p) => p.categoryId === c.id).length;
          return (
            <Link key={c.id} href={`/category/${c.slug}`}
              style={photo ? undefined : { backgroundColor: parseArt(c.image).bg }}
              className={cn("group relative flex flex-col justify-between overflow-hidden rounded-3xl p-5 transition-colors duration-500 sm:p-7",
                i === 0 ? "col-span-2 min-h-[260px] lg:row-span-2 lg:min-h-[480px]" : "min-h-[190px] sm:min-h-[230px]",
                photo ? "text-white" : "hover:bg-primary hover:text-primary-foreground")}>
              {photo && (<><span className="zoom-surface absolute inset-0"><ProductImage src={c.image} alt="" sizes="(min-width:1024px) 25vw, 50vw" /></span><span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" /></>)}
              <span className="relative grid h-11 w-11 place-items-center self-end rounded-full bg-background text-foreground transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={18} /></span>
              <span className="relative">
                <span className={cn("block font-heading font-extrabold leading-none tracking-tight", i === 0 ? "text-4xl sm:text-6xl" : "text-2xl sm:text-3xl")}>{c.name}</span>
                <span className="mt-2 block text-sm opacity-60">{count} {count === 1 ? "product" : "products"}</span>
              </span>
            </Link>
          );
        })}
      </Reveal>
    </section>
  );
}
