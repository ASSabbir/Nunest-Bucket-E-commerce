import { apiClient, endpoints } from "../api";
import type { DataAdapter, Repo } from "./types";

/**
 * Real backend adapter (future phase). Same contract as the mock adapter, so the UI never changes.
 * Order totals and coupon usage should be calculated on the server once it exists.
 */
function createApiRepo<T extends { id: string }>(path: string): Repo<T> {
  return {
    list: () => apiClient.get<T[]>(path).then((r) => r.data),
    upsert: (item) => apiClient.put<T>(`${path}/${item.id}`, item).then((r) => r.data),
    remove: (id) => apiClient.delete(`${path}/${id}`).then(() => undefined),
  };
}

export const apiAdapter: DataAdapter = {
  products: createApiRepo(endpoints.products),
  categories: createApiRepo(endpoints.categories),
  sliders: createApiRepo(endpoints.sliders),
  coupons: createApiRepo(endpoints.coupons),
  campaigns: createApiRepo(endpoints.campaigns),
  orders: createApiRepo(endpoints.orders),
  customers: createApiRepo(endpoints.customers),
  shipments: createApiRepo(endpoints.shipments),
  announcements: createApiRepo(endpoints.announcements),
  locations: { get: () => apiClient.get(endpoints.locations).then((r) => r.data) },
};
