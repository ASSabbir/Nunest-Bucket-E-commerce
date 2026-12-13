import { dataAdapter } from "../adapters";
import { uniqueSlug } from "@/lib/format";
import type { Category } from "@/types";

export const categoriesService = {
  list: async () => (await dataAdapter.categories.list()).sort((a, b) => a.sortOrder - b.sortOrder),
  listActive: async () => (await categoriesService.list()).filter((c) => c.active),
  getBySlug: async (slug: string) => (await categoriesService.listActive()).find((c) => c.slug === slug),
  async save(c: Category) {
    const others = (await dataAdapter.categories.list()).filter((x) => x.id !== c.id).map((x) => x.slug);
    return dataAdapter.categories.upsert({ ...c, slug: c.slug && !others.includes(c.slug) ? c.slug : uniqueSlug(c.slug || c.name, others) });
  },
  remove: (id: string) => dataAdapter.categories.remove(id),
};
