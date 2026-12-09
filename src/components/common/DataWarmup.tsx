"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { analyticsService } from "@/services/modules/analytics.service";
import { announcementsService } from "@/services/modules/announcements.service";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { couponsService } from "@/services/modules/coupons.service";
import { couriersService } from "@/services/modules/couriers.service";
import { customersService } from "@/services/modules/customers.service";
import { deliveryService } from "@/services/modules/delivery.service";
import { ordersService } from "@/services/modules/orders.service";
import { productsService } from "@/services/modules/products.service";
import { slidersService } from "@/services/modules/sliders.service";
import { queryKeys } from "@/services/query/query-client";

/**
 * Loads the data every page needs once the browser is idle, and prefetches page code,
 * so moving between pages shows content straight away instead of a loading pause.
 */
export function DataWarmup({ scope, routes }: { scope: "store" | "admin"; routes: string[] }) {
  const qc = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const run = () => {
      routes.forEach((r) => router.prefetch(r));
      const jobs: [readonly string[], () => Promise<unknown>][] = [
        [queryKeys.products, productsService.list], [queryKeys.categories, categoriesService.list],
        [queryKeys.campaigns, campaignsService.list], [queryKeys.sliders, slidersService.list], [queryKeys.announcements, announcementsService.list],
        ...(scope === "store" ? [[queryKeys.locations, deliveryService.getLocations] as [readonly string[], () => Promise<unknown>]] : [
          [queryKeys.orders, ordersService.list], [queryKeys.customers, customersService.list], [queryKeys.coupons, couponsService.list],
          [queryKeys.shipments, couriersService.list], [["analytics", "all"], () => analyticsService.getSummary("all")],
        ] as [readonly string[], () => Promise<unknown>][]),
      ];
      jobs.forEach(([queryKey, queryFn]) => qc.prefetchQuery({ queryKey, queryFn }));
    };
    // Wait for the page to settle so this never competes with the first paint.
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(run); else setTimeout(run, 800);
  }, [qc, router, routes, scope]);

  return null;
}
