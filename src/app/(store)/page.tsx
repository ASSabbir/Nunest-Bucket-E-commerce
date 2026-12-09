import type { Metadata } from "next";
import { BrandStory } from "@/components/storefront/BrandStory";
import { CategoryShowcase } from "@/components/storefront/CategoryShowcase";
import { HeroBento } from "@/components/storefront/HeroBento";
import { MarqueeStrip } from "@/components/storefront/MarqueeStrip";
import { Newsletter } from "@/components/storefront/Newsletter";
import { ProductRail } from "@/components/storefront/ProductRail";
import { ProductSpotlight } from "@/components/storefront/ProductSpotlight";
import { PromoBanner } from "@/components/storefront/PromoBanner";
import { TrustStrip } from "@/components/storefront/TrustStrip";
import { VideoShowcase } from "@/components/storefront/VideoShowcase";
import { seoDefaults } from "@/config/seo";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
import { slidersService } from "@/services/modules/sliders.service";

export const metadata: Metadata = { title: { absolute: seoDefaults.title }, description: seoDefaults.description, alternates: { canonical: "/" } };

// Server component: loads data on the server so the first paint already has content.
export default async function HomePage() {
  const [products, categories, sliders, campaigns] = await Promise.all([
    productsService.listPublished(), categoriesService.listActive(), slidersService.listActive(), campaignsService.list(),
  ]);

  return (
    <>
      <HeroBento initial={sliders} />
      <MarqueeStrip />
      <CategoryShowcase initialCategories={categories} initialProducts={products} />
      <ProductSpotlight initial={products} />
      <ProductRail kind="featured" initial={products} />
      <ProductRail kind="bestSellers" initial={products} tinted />
      <ProductRail kind="newArrivals" initial={products} />
      <BrandStory initialProducts={products} initialCategories={categories} />
      <PromoBanner initial={campaigns} />
      <VideoShowcase initial={products} />
      <TrustStrip />
      <Newsletter />
    </>
  );
}