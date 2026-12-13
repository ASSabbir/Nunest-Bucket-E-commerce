import type {
  Announcement, Campaign, Category, Coupon, CourierShipment, Customer, LocationData, Order, Product, Slider,
} from "@/types";

/** Minimal CRUD contract every collection must satisfy. */
export interface Repo<T extends { id: string }> {
  list(): Promise<T[]>;
  upsert(item: T): Promise<T>;
  remove(id: string): Promise<void>;
}

/** What the services need from a data source. Mock and API adapters both implement this. */
export interface DataAdapter {
  products: Repo<Product>;
  categories: Repo<Category>;
  sliders: Repo<Slider>;
  coupons: Repo<Coupon>;
  campaigns: Repo<Campaign>;
  orders: Repo<Order>;
  customers: Repo<Customer>;
  shipments: Repo<CourierShipment>;
  announcements: Repo<Announcement>;
  locations: { get(): Promise<LocationData> };
}
