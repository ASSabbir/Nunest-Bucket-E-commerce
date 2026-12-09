"use client";
import { Grid2x2, Grid3x3, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState, ProductGridSkeleton } from "@/components/ui/States";
import { useCampaigns, useCategories, useProducts } from "@/hooks/useCatalog";
import { filterProducts, freeDeliveryIds, type ShopFilters } from "@/lib/catalog";
import { cn, formatTaka } from "@/lib/format";
import type { Campaign, Category, Product } from "@/types";
import { ProductGrid } from "./ProductGrid";

const PAGE_SIZE = 8;
const PRICE_BANDS = [
  { label: "Under ৳500", min: undefined, max: 499 }, { label: "৳500 to ৳1,000", min: 500, max: 1000 },
  { label: "৳1,000 to ৳2,000", min: 1000, max: 2000 }, { label: "Over ৳2,000", min: 2001, max: undefined },
];

/** Product listing with filters. Every filter lives in the URL, so results can be shared. */
export function ShopClient({ initialProducts, initialCategories, initialCampaigns, lockedCategory }: {
  initialProducts: Product[]; initialCategories: Category[]; initialCampaigns: Campaign[]; lockedCategory?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [cols, setCols] = useState<3 | 4>(4);

  const { data: products, isLoading } = useProducts(initialProducts);
  const { data: categories = [] } = useCategories(initialCategories);
  const { data: campaigns = [] } = useCampaigns(initialCampaigns);

  const num = (k: string) => (params.get(k) ? Number(params.get(k)) : undefined);
  const filters: ShopFilters = {
    q: params.get("q") ?? undefined, category: lockedCategory ?? params.get("category") ?? undefined,
    min: num("min"), max: num("max"), inStock: params.get("inStock") === "1", bestSeller: params.get("bestSeller") === "1",
    freeDelivery: params.get("freeDelivery") === "1", sort: (params.get("sort") as ShopFilters["sort"]) ?? "latest",
  };
  const page = num("page") ?? 1;

  const setParams = (changes: Record<string, string | undefined>, keepPage = false) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!keepPage) next.delete("page");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const results = useMemo(() => {
    const idBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.id]));
    return filterProducts(products ?? [], filters, idBySlug, freeDeliveryIds(campaigns));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, categories, campaigns, params, lockedCategory]);

  const visible = results.slice(0, page * PAGE_SIZE);
  const checkbox = "h-4 w-4 accent-[var(--primary)]";

  // Active filter pills with a remove button.
  const pills: { label: string; clear: Record<string, undefined> }[] = [
    filters.q && { label: `“${filters.q}”`, clear: { q: undefined } },
    !lockedCategory && filters.category && { label: categories.find((c) => c.slug === filters.category)?.name ?? filters.category, clear: { category: undefined } },
    (filters.min !== undefined || filters.max !== undefined) && { label: `${filters.min !== undefined ? formatTaka(filters.min) : "৳0"} to ${filters.max !== undefined ? formatTaka(filters.max) : "any"}`, clear: { min: undefined, max: undefined } },
    filters.inStock && { label: "In stock", clear: { inStock: undefined } },
    filters.bestSeller && { label: "Best sellers", clear: { bestSeller: undefined } },
    filters.freeDelivery && { label: "Free delivery", clear: { freeDelivery: undefined } },
  ].filter(Boolean) as never;

  return (
    <div className="container-page pb-20">
      {/* Category quick filter */}
      <nav aria-label="Categories" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
        {lockedCategory ? (
          <>
            <Link href="/shop" className="whitespace-nowrap rounded-full border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:border-foreground">All products</Link>
            {categories.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className={cn("whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition-colors", c.slug === lockedCategory ? "border-foreground bg-foreground text-primary-foreground" : "border-border hover:border-foreground")}>{c.name}</Link>)}
          </>
        ) : (
          <>
            <button onClick={() => setParams({ category: undefined })} className={cn("whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition-colors", !filters.category ? "border-foreground bg-foreground text-primary-foreground" : "border-border hover:border-foreground")}>All products</button>
            {categories.map((c) => <button key={c.id} onClick={() => setParams({ category: c.slug })} className={cn("whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition-colors", filters.category === c.slug ? "border-foreground bg-foreground text-primary-foreground" : "border-border hover:border-foreground")}>{c.name}</button>)}
          </>
        )}
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <p className="text-sm text-muted"><b className="text-foreground">{results.length}</b> {results.length === 1 ? "product" : "products"}</p>
        <div className="flex items-center gap-3">
          <button onClick={() => setFiltersOpen((v) => !v)} className="btn-outline btn-sm lg:hidden"><SlidersHorizontal size={14} /> Filters</button>
          <div className="hidden rounded-full border border-border p-1 lg:flex" role="group" aria-label="Grid size">
            {([3, 4] as const).map((n) => <button key={n} onClick={() => setCols(n)} aria-pressed={cols === n} aria-label={`${n} columns`} className={cn("grid h-8 w-8 place-items-center rounded-full transition-colors", cols === n ? "bg-primary text-primary-foreground" : "text-muted")}>{n === 3 ? <Grid2x2 size={15} /> : <Grid3x3 size={15} />}</button>)}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only text-muted sm:not-sr-only">Sort by</span>
            <select value={filters.sort} onChange={(e) => setParams({ sort: e.target.value })} className="input min-h-10 w-auto py-0">
              <option value="latest">Latest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="popular">Popularity</option>
            </select>
          </label>
        </div>
      </div>

      {pills.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {pills.map((p) => <button key={p.label} onClick={() => setParams(p.clear)} className="inline-flex items-center gap-1.5 rounded-full bg-secondary py-1.5 pl-4 pr-3 text-sm transition-colors hover:bg-border">{p.label}<X size={14} /></button>)}
          <button onClick={() => router.replace(pathname, { scroll: false })} className="link-underline ml-1 text-sm">Clear all</button>
        </div>
      )}

      <div className="grid gap-12 lg:grid-cols-[230px_1fr]">
        <aside className={cn("space-y-7 lg:sticky lg:top-28 lg:self-start", filtersOpen ? "block" : "hidden", "lg:block")} aria-label="Filters">
          <div>
            <label htmlFor="q" className="label">Search</label>
            <input id="q" defaultValue={filters.q} key={filters.q} placeholder="Search products" className="input"
              onKeyDown={(e) => e.key === "Enter" && setParams({ q: e.currentTarget.value })} onBlur={(e) => e.target.value !== (filters.q ?? "") && setParams({ q: e.target.value })} />
          </div>

          <fieldset>
            <legend className="label">Price</legend>
            <div className="mb-3 flex flex-wrap gap-2">
              {PRICE_BANDS.map((b) => {
                const on = filters.min === b.min && filters.max === b.max;
                return <button key={b.label} onClick={() => setParams(on ? { min: undefined, max: undefined } : { min: b.min?.toString(), max: b.max?.toString() })} aria-pressed={on}
                  className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", on ? "border-foreground bg-foreground text-primary-foreground" : "border-border hover:border-foreground")}>{b.label}</button>;
              })}
            </div>
            <div className="flex gap-2">
              <input aria-label="Minimum price" type="number" min={0} placeholder="Min" defaultValue={filters.min} key={`min${filters.min}`} className="input px-3" onBlur={(e) => setParams({ min: e.target.value || undefined })} />
              <input aria-label="Maximum price" type="number" min={0} placeholder="Max" defaultValue={filters.max} key={`max${filters.max}`} className="input px-3" onBlur={(e) => setParams({ max: e.target.value || undefined })} />
            </div>
          </fieldset>

          <fieldset className="space-y-2.5 text-sm">
            <legend className="label">Show only</legend>
            <label className="flex items-center gap-2.5"><input type="checkbox" className={checkbox} checked={filters.inStock} onChange={(e) => setParams({ inStock: e.target.checked ? "1" : undefined })} /> In stock</label>
            <label className="flex items-center gap-2.5"><input type="checkbox" className={checkbox} checked={filters.bestSeller} onChange={(e) => setParams({ bestSeller: e.target.checked ? "1" : undefined })} /> Best sellers</label>
            <label className="flex items-center gap-2.5"><input type="checkbox" className={checkbox} checked={filters.freeDelivery} onChange={(e) => setParams({ freeDelivery: e.target.checked ? "1" : undefined })} /> Free delivery</label>
          </fieldset>

          <div className="rounded-2xl bg-secondary p-5 text-sm">
            <p className="font-semibold">Cash on delivery</p>
            <p className="mt-1 text-muted">Pay when your parcel arrives. Delivery from ৳70.</p>
          </div>
        </aside>

        <div>
          {isLoading ? <ProductGridSkeleton /> : visible.length === 0 ? (
            <EmptyState title="No products match" text="Try removing a filter or searching for something else." href="/shop" cta="See all products" />
          ) : (
            <>
              <ProductGrid products={visible} priorityCount={4} cols={cols} />
              <div className="mt-14 text-center">
                <p className="mb-4 text-sm text-muted">Showing {visible.length} of {results.length}</p>
                <div className="mx-auto mb-6 h-1 max-w-xs overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-foreground transition-all duration-700" style={{ width: `${(visible.length / results.length) * 100}%` }} /></div>
                {visible.length < results.length && <button onClick={() => setParams({ page: String(page + 1) }, true)} className="btn-outline px-10">Load more</button>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
