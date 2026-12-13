import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StoreNotice } from "@/components/storefront/StoreNotice";
import { Breadcrumbs } from "@/components/storefront/Breadcrumbs";
import { ShopClient } from "@/components/storefront/ShopClient";
import { ProductGridSkeleton } from "@/components/ui/States";
import { RichText } from "@/components/common/RichText";
import { stripHtml } from "@/lib/sanitize";
import { isApiMode } from "@/lib/catalog";
import { safe } from "@/lib/safe";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await safe(categoriesService.getBySlug(slug));
  if (!category) return { title: "Category" };
  return {
    title: category.seo?.title ?? category.name, description: category.seo?.description || stripHtml(category.description),
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [category, categoriesOrNull, productsOrNull, campaignsOrNull] = await Promise.all([
    safe(categoriesService.getBySlug(slug)), safe(categoriesService.listActive()), safe(productsService.listPublished()), safe(campaignsService.list()),
  ]);
  // Backend offline or too slow: say so politely (a 404 would wrongly say the category does not exist).
  if (categoriesOrNull === null || productsOrNull === null) return <StoreNotice full />;
  const categories = categoriesOrNull, products = productsOrNull, campaigns = campaignsOrNull ?? [];
  if (!category && isApiMode) notFound();

  return (
    <>
      <div className="container-page">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Categories", href: "/categories" }, { label: category?.name ?? slug }]} />
        <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">{category?.name ?? slug}</h1>
        {category && <RichText html={category.description} className="mt-3 max-w-xl text-muted" />}
        <div className="h-8" />
      </div>
      <Suspense fallback={<div className="container-page"><ProductGridSkeleton /></div>}>
        <ShopClient initialProducts={products} initialCategories={categories} initialCampaigns={campaigns} lockedCategory={slug} />
      </Suspense>
    </>
  );
}