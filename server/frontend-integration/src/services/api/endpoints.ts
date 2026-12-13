// REST endpoints of the Nunest backend (all under /api/v1, see the backend's API.md).
// "public" paths serve the storefront (active items only). "admin" paths serve the admin panel (everything, needs login).
export const endpoints = {
  products: { public: "/products", admin: "/admin/products" },
  categories: { public: "/categories", admin: "/admin/categories" },
  sliders: { public: "/sliders", admin: "/admin/sliders" },
  announcements: { public: "/announcements", admin: "/admin/announcements" },
  campaigns: { public: "/campaigns", admin: "/admin/campaigns" },
  coupons: { admin: "/admin/coupons" },
  orders: { admin: "/admin/orders" },
  customers: { admin: "/admin/customers" },
  couriers: { admin: "/admin/couriers" },
  locations: "/locations",
} as const;
