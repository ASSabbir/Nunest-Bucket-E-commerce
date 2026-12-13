import type { Metadata } from "next";
import { BrandStory } from "@/components/storefront/BrandStory";
import { CategoryShowcase } from "@/components/storefront/CategoryShowcase";
import { HeroBento } from "@/components/storefront/HeroBento";
import { MarqueeStrip } from "@/components/storefront/MarqueeStrip";
import { Newsletter } from "@/components/storefront/Newsletter";
import { ProductRail } from "@/components/storefront/ProductRail";
import { ProductSpotlight } from "@/components/storefront/ProductSpotlight";
import { PromoBanner } from "@/components/storefront/PromoBanner";
import { StoreNotice } from "@/components/storefront/StoreNotice";
import { TrustStrip } from "@/components/storefront/TrustStrip";
import { VideoShowcase } from "@/components/storefront/VideoShowcase";
import { seoDefaults } from "@/config/seo";
import { safe } from "@/lib/safe";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
import { slidersService } from "@/services/modules/sliders.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
export const metadata: Metadata = { title: { absolute: seoDefaults.title }, description: seoDefaults.description, alternates: { canonical: "/" } };

// Server component: loads data on the server so the first paint already has content.
export default async function HomePage() {
  const [productsOrNull, categoriesOrNull, slidersOrNull, campaignsOrNull] = await Promise.all([
    safe(productsService.listPublished()), safe(categoriesService.listActive()), safe(slidersService.listActive()), safe(campaignsService.list()),
  ]);
  const down = productsOrNull === null || categoriesOrNull === null; // backend offline or too slow: show the page without data
  const products = productsOrNull ?? [], categories = categoriesOrNull ?? [], sliders = slidersOrNull ?? [], campaigns = campaignsOrNull ?? [];

  return (
    <>
      {down && <StoreNotice />}
      <HeroBento initial={sliders} />
      <MarqueeStrip />
      <CategoryShowcase initialCategories={categories} initialProducts={products} />
      <ProductRail kind="bestSellers" initial={products} tinted />
      <ProductRail kind="featured" initial={products} />
      <ProductSpotlight initial={products} />
      
      <ProductRail kind="newArrivals" initial={products} />
      <BrandStory initialProducts={products} initialCategories={categories} />
      <PromoBanner initial={campaigns} />
      <VideoShowcase initial={products} />
      <TrustStrip />
      <Newsletter />
    </>
  );
}