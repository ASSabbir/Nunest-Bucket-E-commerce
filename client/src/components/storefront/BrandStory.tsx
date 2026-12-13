"use client";
import { CountUp } from "@/components/common/CountUp";
import { Reveal } from "@/components/common/Reveal";
import { useCategories, useProducts } from "@/hooks/useCatalog";
import type { Category, Product } from "@/types";

/** Big statement with numbers pulled from the live catalogue. */
export function BrandStory({ initialProducts, initialCategories }: { initialProducts: Product[]; initialCategories: Category[] }) {
  const { data: products = [] } = useProducts(initialProducts);
  const { data: categories = [] } = useCategories(initialCategories);
  const stats = [
    { value: products.length, label: "products in the catalogue" },
    { value: categories.length, label: "categories to explore" },
    { value: 64, label: "districts we deliver to" },
  ];
  return (
    <section className="container-page section">
      <Reveal>
        <p className="display max-w-5xl text-[clamp(2rem,5.4vw,4.6rem)]">
          The small things you wear every day should be <span className="text-accent">good</span>. We start with socks, and hold everything else to the same standard.
        </p>
      </Reveal>
      <Reveal stagger className="mt-16 grid gap-10 border-t border-border pt-10 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label}>
            <CountUp to={s.value} className="font-heading text-6xl font-extrabold tracking-tighter sm:text-7xl" />
            <p className="mt-2 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
