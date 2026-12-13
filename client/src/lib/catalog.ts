import type { Campaign, Product } from "@/types";
import { stripHtml } from "./sanitize";
import { isWithin, unitPrice } from "./pricing";

export interface ShopFilters {
  q?: string; category?: string; min?: number; max?: number;
  inStock?: boolean; bestSeller?: boolean; freeDelivery?: boolean;
  sort?: "latest" | "price-asc" | "price-desc" | "popular";
}

/** Product ids covered by an active free-delivery campaign right now. */
export const freeDeliveryIds = (campaigns: Campaign[], now = new Date()) =>
  new Set(campaigns.filter((c) => c.active && isWithin(c.startDate, c.endDate, now)).flatMap((c) => c.productIds));

/** Filter + sort the product list for the shop page. Pure, so it is easy to test. */
export function filterProducts(
  products: Product[], f: ShopFilters, categoryIdBySlug: Record<string, string>, freeIds: Set<string>,
): Product[] {
  const q = f.q?.trim().toLowerCase();
  const list = products.filter((p) => {
    if (q && !`${p.name} ${stripHtml(p.description)}`.toLowerCase().includes(q)) return false;
    if (f.category && p.categoryId !== categoryIdBySlug[f.category]) return false;
    const price = unitPrice(p);
    if (f.min !== undefined && price < f.min) return false;
    if (f.max !== undefined && price > f.max) return false;
    if (f.inStock && p.stock <= 0) return false;
    if (f.bestSeller && !p.isBestSeller) return false;
    if (f.freeDelivery && !freeIds.has(p.id)) return false;
    return true;
  });
  const sorters: Record<string, (a: Product, b: Product) => number> = {
    "price-asc": (a, b) => unitPrice(a) - unitPrice(b),
    "price-desc": (a, b) => unitPrice(b) - unitPrice(a),
    popular: (a, b) => b.sold - a.sold,
    latest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  return list.sort(sorters[f.sort ?? "latest"]);
}

/** Sliders shown on the storefront: active and inside their schedule, in display order. */
export const activeSliders = <T extends { active: boolean; startDate: string; endDate: string; position: number }>(list: T[]) =>
  list.filter((s) => s.active && isWithin(s.startDate, s.endDate)).sort((a, b) => a.position - b.position);

/**
 * In mock mode, admin edits live in the visitor's browser, so the server cannot know about
 * products or categories created there. Pages therefore only hard-404 when a real API is in use.
 */
export const isApiMode = process.env.NEXT_PUBLIC_DATA_MODE === "api";
