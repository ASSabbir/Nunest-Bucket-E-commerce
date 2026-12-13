import { cn } from "@/lib/format";
import type { Product } from "@/types";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ products, priorityCount = 0, cols = 4 }: { products: Product[]; priorityCount?: number; cols?: 3 | 4 }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-10", cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
      {products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < priorityCount} />)}
    </div>
  );
}
