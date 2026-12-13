import { dataAdapter } from "../adapters";
import { uniqueSlug } from "@/lib/format";
import type { Product } from "@/types";

export const productsService = {
  list: () => dataAdapter.products.list(),
  /** Storefront only sees published products. */
  listPublished: async () => (await dataAdapter.products.list()).filter((p) => p.status === "active"),
  getBySlug: async (slug: string) => (await dataAdapter.products.list()).find((p) => p.slug === slug && p.status === "active"),
  /** The URL slug is created automatically from the name (and kept stable when editing). */
  async save(p: Product) {
    const others = (await dataAdapter.products.list()).filter((x) => x.id !== p.id).map((x) => x.slug);
    return dataAdapter.products.upsert({ ...p, slug: p.slug && !others.includes(p.slug) ? p.slug : uniqueSlug(p.slug || p.name, others) });
  },
  remove: (id: string) => dataAdapter.products.remove(id),
};
