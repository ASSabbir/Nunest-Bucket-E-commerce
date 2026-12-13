import { apiClient, endpoints } from "../api";
import type { DataAdapter, Repo } from "./types";

/** The admin panel lives under /admin: there we read everything (drafts too). Elsewhere the storefront reads public data only. */
const inAdmin = () => typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

function repo<T extends { id: string }>(e: { public?: string; admin: string }): Repo<T> {
  return {
    list: () => apiClient.get<T[]>(inAdmin() || !e.public ? e.admin : e.public).then((r) => r.data),
    upsert: (item) => apiClient.put<T>(`${e.admin}/${item.id}`, item).then((r) => r.data),
    remove: (id) => apiClient.delete(`${e.admin}/${id}`).then(() => undefined),
  };
}

// Orders, shipments and customer accounts are never written as raw rows from the browser:
// the server owns prices, stock, status rules and sign-in. Writes go through the service functions.
const readOnly = <T extends { id: string }>(list: () => Promise<T[]>): Repo<T> => ({
  list,
  upsert: () => Promise.reject(new Error("This is changed through the server, not saved directly.")),
  remove: () => Promise.reject(new Error("This cannot be deleted from here.")),
});

export const apiAdapter: DataAdapter = {
  products: repo(endpoints.products),
  categories: repo(endpoints.categories),
  sliders: repo(endpoints.sliders),
  coupons: repo(endpoints.coupons),
  campaigns: repo(endpoints.campaigns),
  announcements: repo(endpoints.announcements),
  orders: readOnly(() => apiClient.get(endpoints.orders.admin).then((r) => r.data)),
  customers: readOnly(() => apiClient.get(endpoints.customers.admin).then((r) => r.data)),
  shipments: readOnly(() => apiClient.get(endpoints.couriers.admin).then((r) => r.data.shipments)),
  locations: { get: () => apiClient.get(endpoints.locations).then((r) => r.data) },
};
