import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/seo";
import { safe } from "@/lib/safe";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";

// Public pages only. Admin routes are never listed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [productsOrNull, categoriesOrNull] = await Promise.all([safe(productsService.listPublished()), safe(categoriesService.listActive())]);
  const products = productsOrNull ?? [], categories = categoriesOrNull ?? [];
  const pages = ["", "/shop", "/categories", "/track-order", "/about", "/contact"].map((p) => ({ url: `${siteUrl}${p}` }));
  return [
    ...pages,
    ...categories.map((c) => ({ url: `${siteUrl}/category/${c.slug}` })),
    ...products.map((p) => ({ url: `${siteUrl}/product/${p.slug}`, lastModified: p.createdAt })),
  ];
}