import type { DataAdapter, Repo } from "./types";
import { readJSON, storageKey, writeJSON } from "@/lib/storage";

/**
 * Mock data source (Phase 1).
 * - Reads seed data from the JSON fixtures in src/data (loaded lazily, so they are
 *   not part of the first page load).
 * - Saves changes to localStorage so admin edits and demo orders survive a refresh.
 * Browser storage is for the demo only; it is never an authoritative record.
 */
function createMockRepo<T extends { id: string }>(name: string, loadSeed: () => Promise<T[]>): Repo<T> {
  const key = storageKey(name);

  // Saved data wins; otherwise fall back to the fixture.
  const read = async (): Promise<T[]> => readJSON<T[]>(key) ?? (await loadSeed());

  return {
    list: read,
    async upsert(item) {
      const items = await read();
      const index = items.findIndex((i) => i.id === item.id);
      if (index >= 0) items[index] = item;
      else items.unshift(item);
      writeJSON(key, items);
      return item;
    },
    async remove(id) {
      writeJSON(key, (await read()).filter((i) => i.id !== id));
    },
  };
}

// `import()` + cast keeps each fixture in its own lazy chunk.
const seed = <T,>(loader: () => Promise<{ default: unknown }>) => () => loader().then((m) => m.default as T[]);

export const mockAdapter: DataAdapter = {
  products: createMockRepo("products", seed(() => import("@/data/products.json"))),
  categories: createMockRepo("categories", seed(() => import("@/data/categories.json"))),
  sliders: createMockRepo("sliders", seed(() => import("@/data/sliders.json"))),
  coupons: createMockRepo("coupons", seed(() => import("@/data/coupons.json"))),
  campaigns: createMockRepo("campaigns", seed(() => import("@/data/campaigns.json"))),
  orders: createMockRepo("orders", seed(() => import("@/data/orders.json"))),
  customers: createMockRepo("customers", seed(() => import("@/data/customers.json"))),
  shipments: createMockRepo("shipments", seed(() => import("@/data/shipments.json"))),
  announcements: createMockRepo("announcements", seed(() => import("@/data/announcements.json"))),
  locations: { get: () => import("@/data/locations/bangladesh.json").then((m) => m.default as never) },
};
