"use client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/services/query/query-client";
import { productsService } from "@/services/modules/products.service";
import { categoriesService } from "@/services/modules/categories.service";
import { slidersService } from "@/services/modules/sliders.service";
import { campaignsService } from "@/services/modules/campaigns.service";
import { announcementsService } from "@/services/modules/announcements.service";
import { deliveryService } from "@/services/modules/delivery.service";
import { activeSliders, isApiMode } from "@/lib/catalog";
import type { Announcement, Campaign, Category, Product, Slider } from "@/types";

// Storefront hooks. Pages pass server-rendered `initial` data so the first paint has content;
// the hook then refreshes from the data source (picks up admin edits from the browser).
const fromServer = (initial: unknown) => ({ initialData: initial as never, initialDataUpdatedAt: 0 });

/**
 * `synced` is true once the data is the REAL data. In demo (mock) mode the server only knows the sample
 * data, while your admin edits live in this browser, so the first paint can differ from the final one.
 * Components fade in when `synced` turns true instead of flashing the sample data first.
 * With a real API the server data is the real data, so it is true straight away.
 */
const withSync = <T extends { dataUpdatedAt: number; isError: boolean }>(q: T) => ({ ...q, synced: isApiMode || q.dataUpdatedAt > 0 || q.isError });

const published = (list: Product[]) => list.filter((p) => p.status === "active");
const activeCats = (list: Category[]) => list.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder);
const activeAnnouncements = (list: Announcement[]) => list.filter((a) => a.active).sort((a, b) => a.position - b.position);

export const useProducts = (initial?: Product[]) =>
  withSync(useQuery({ queryKey: queryKeys.products, queryFn: productsService.list, select: published, ...(initial ? fromServer(initial) : {}) }));

export const useCategories = (initial?: Category[]) =>
  withSync(useQuery({ queryKey: queryKeys.categories, queryFn: categoriesService.list, select: activeCats, ...(initial ? fromServer(initial) : {}) }));

export const useSliders = (initial?: Slider[]) =>
  withSync(useQuery({ queryKey: queryKeys.sliders, queryFn: slidersService.list, select: activeSliders<Slider>, ...(initial ? fromServer(initial) : {}) }));

export const useCampaigns = (initial?: Campaign[]) =>
  withSync(useQuery({ queryKey: queryKeys.campaigns, queryFn: campaignsService.list, ...(initial ? fromServer(initial) : {}) }));

export const useAnnouncements = (initial?: Announcement[]) =>
  withSync(useQuery({ queryKey: queryKeys.announcements, queryFn: announcementsService.list, select: activeAnnouncements, ...(initial ? fromServer(initial) : {}) }));

export const useLocations = () =>
  useQuery({ queryKey: queryKeys.locations, queryFn: deliveryService.getLocations, staleTime: Infinity });