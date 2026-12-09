import { QueryClient } from "@tanstack/react-query";

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 } },
  });

// One key per collection. Invalidating a key refreshes every screen that uses it.
export const queryKeys = {
  products: ["products"], categories: ["categories"], sliders: ["sliders"], coupons: ["coupons"],
  campaigns: ["campaigns"], orders: ["orders"], customers: ["customers"], shipments: ["shipments"],
  locations: ["locations"], announcements: ["announcements"],
} as const;
