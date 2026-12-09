// Anticipated REST endpoints (a design aid, not a backend commitment).
export const endpoints = {
  products: "/products",
  categories: "/categories",
  sliders: "/sliders",
  coupons: "/coupons",
  campaigns: "/campaigns",
  orders: "/orders",
  customers: "/customers",
  announcements: "/announcements",
  shipments: "/admin/couriers/parcels",
  locations: "/locations",
} as const;
