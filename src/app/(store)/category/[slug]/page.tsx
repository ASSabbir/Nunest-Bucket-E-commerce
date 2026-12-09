import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/storefront/Breadcrumbs";
import { ShopClient } from "@/components/storefront/ShopClient";
import { ProductGridSkeleton } from "@/components/ui/States";
import { RichText } from "@/components/common/RichText";
import { stripHtml } from "@/lib/sanitize";
import { isApiMode } from "@/lib/catalog";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoriesService.getBySlug(slug);
  if (!category) return { title: "Category" };
  return {
    title: category.seo?.title ?? category.name, description: category.seo?.description || stripHtml(category.description),
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [category, categories, products, campaigns] = await Promise.all([
    categoriesService.getBySlug(slug), categoriesService.listActive(), productsService.listPublished(), campaignsService.list(),
  ]);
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
