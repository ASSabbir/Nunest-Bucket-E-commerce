"use client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/services/query/query-client";
import { productsService } from "@/services/modules/products.service";
import { categoriesService } from "@/services/modules/categories.service";
import { slidersService } from "@/services/modules/sliders.service";
import { campaignsService } from "@/services/modules/campaigns.service";
import { announcementsService } from "@/services/modules/announcements.service";
import { deliveryService } from "@/services/modules/delivery.service";
import { activeSliders } from "@/lib/catalog";
import type { Announcement, Campaign, Category, Product, Slider } from "@/types";

// Storefront hooks. Pages pass server-rendered `initial` data so the first paint has content;
// the hook then refreshes from the data source (picks up admin edits from the browser).
const fromServer = (initial: unknown) => ({ initialData: initial as never, initialDataUpdatedAt: 0 });

const published = (list: Product[]) => list.filter((p) => p.status === "active");
const activeCats = (list: Category[]) => list.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder);

export const useProducts = (initial?: Product[]) =>
  useQuery({ queryKey: queryKeys.products, queryFn: productsService.list, select: published, ...(initial ? fromServer(initial) : {}) });

export const useCategories = (initial?: Category[]) =>
  useQuery({ queryKey: queryKeys.categories, queryFn: categoriesService.list, select: activeCats, ...(initial ? fromServer(initial) : {}) });

export const useSliders = (initial?: Slider[]) =>
  useQuery({ queryKey: queryKeys.sliders, queryFn: slidersService.list, select: activeSliders<Slider>, ...(initial ? fromServer(initial) : {}) });

export const useCampaigns = (initial?: Campaign[]) =>
  useQuery({ queryKey: queryKeys.campaigns, queryFn: campaignsService.list, ...(initial ? fromServer(initial) : {}) });

export const useLocations = () =>
  useQuery({ queryKey: queryKeys.locations, queryFn: deliveryService.getLocations, staleTime: Infinity });

const activeAnnouncements = (list: Announcement[]) => list.filter((a) => a.active).sort((a, b) => a.position - b.position);
export const useAnnouncements = (initial?: Announcement[]) =>
  useQuery({ queryKey: queryKeys.announcements, queryFn: announcementsService.list, select: activeAnnouncements, ...(initial ? fromServer(initial) : {}) });
