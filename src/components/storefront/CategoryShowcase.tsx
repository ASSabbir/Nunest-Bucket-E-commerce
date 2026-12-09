"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { parseArt } from "@/components/common/ProductArt";
import { ProductImage } from "@/components/common/ProductImage";
import { Reveal } from "@/components/common/Reveal";
import { useCategories, useProducts } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import type { Category, Product } from "@/types";

const isDarkHex = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.55;
};

// A different shape for every tile. On hover each one morphs into another shape.
// (Full class names are written out so Tailwind can find them.)
const SHAPES = [
  { span: "col-span-2 lg:col-span-5 lg:row-span-2 aspect-[4/3] lg:aspect-auto", shape: "rounded-[2.5rem] hover:rounded-t-[16rem] hover:rounded-b-[2.5rem]", center: false },
  { span: "lg:col-span-4", shape: "rounded-full hover:rounded-[2rem]", center: true },
  { span: "lg:col-span-3", shape: "rounded-[2rem] hover:rounded-full", center: true },
  { span: "lg:col-span-3", shape: "rounded-t-[999px] rounded-b-[2rem] hover:rounded-[2rem]", center: true },
  { span: "lg:col-span-4", shape: "rounded-[2rem] hover:rounded-tr-[9rem] hover:rounded-bl-[9rem]", center: false },
];

/** Artistic category collage: mixed shapes that morph on hover, big type, counts from the live catalogue. */
export function CategoryShowcase({ initialCategories, initialProducts }: { initialCategories: Category[]; initialProducts: Product[] }) {
  const { data: categories = [] } = useCategories(initialCategories);
  const { data: products = [] } = useProducts(initialProducts);

  return (
    <section className="section container-page">
      <Reveal className="mb-12 grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-end">
        <h2 className="display text-[clamp(2.4rem,5.5vw,4.5rem)]">Find your <span className="text-accent">corner</span> of the store</h2>
        <p className="max-w-sm text-muted md:justify-self-end">Five departments, one standard. Pick a shape and step inside.</p>
      </Reveal>

      <Reveal stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[270px] lg:grid-cols-12">
        {categories.map((c, i) => {
          const s = SHAPES[i % SHAPES.length];
          const photo = !c.image.startsWith("art:");
          const tone = photo ? "#171717" : parseArt(c.image).bg;
          const dark = photo || isDarkHex(tone);
          const count = products.filter((p) => p.categoryId === c.id).length;
          return (
            <Link key={c.id} href={`/category/${c.slug}`} style={photo ? undefined : { backgroundColor: tone }}
              className={cn("group relative isolate flex aspect-square flex-col justify-between overflow-hidden p-5 transition-[border-radius,transform,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-2xl sm:p-7 lg:aspect-auto",
                s.span, s.shape, dark ? "text-white" : "text-foreground")}>
              {photo && <><span className="zoom-surface absolute inset-0 -z-10"><ProductImage src={c.image} alt="" sizes="(min-width:1024px) 40vw, 50vw" /></span><span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/65 to-transparent" /></>}
              {!photo && <span aria-hidden className="outline-num pointer-events-none absolute -right-3 -top-6 -z-10 select-none font-heading text-[9rem] font-extrabold leading-none opacity-[0.12]">{String(i + 1).padStart(2, "0")}</span>}

              <span className={cn("grid h-11 w-11 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45", s.center ? "self-center" : "self-end", dark ? "bg-white text-foreground" : "bg-primary text-primary-foreground")}><ArrowUpRight size={18} /></span>
              <span className={s.center ? "text-center" : ""}>
                <span className={cn("block font-heading font-extrabold leading-none tracking-tight", i === 0 ? "text-4xl sm:text-6xl lg:text-7xl" : "text-2xl sm:text-3xl")}>{c.name}</span>
                <span className="mt-2 block text-sm opacity-70">{count} {count === 1 ? "product" : "products"}</span>
              </span>
            </Link>
          );
        })}
      </Reveal>
    </section>
  );
}