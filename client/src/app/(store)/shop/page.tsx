import type { Metadata } from "next";
import { Suspense } from "react";
import { Newsletter } from "@/components/storefront/Newsletter";
import { StoreNotice } from "@/components/storefront/StoreNotice";
import { Faq } from "@/components/storefront/Faq";
import { ShopClient } from "@/components/storefront/ShopClient";
import { TrustStrip } from "@/components/storefront/TrustStrip";
import { ProductGridSkeleton } from "@/components/ui/States";
import { safe } from "@/lib/safe";
import { campaignsService } from "@/services/modules/campaigns.service";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse premium socks, watches, shoes and accessories. Filter by price, category and availability.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const [productsOrNull, categoriesOrNull, campaignsOrNull] = await Promise.all([safe(productsService.listPublished()), safe(categoriesService.listActive()), safe(campaignsService.list())]);
  const down = productsOrNull === null || categoriesOrNull === null; // backend offline or too slow: show the page without data
  const products = productsOrNull ?? [], categories = categoriesOrNull ?? [], campaigns = campaignsOrNull ?? [];
  return (
    <>
      {down && <StoreNotice />}
      <section className="bg-secondary">
        <div className="container-page grid gap-6 py-14 sm:py-20 md:grid-cols-[1.3fr_1fr] md:items-end">
          <div>
            <p className="mb-4 text-sm text-muted">Home / Shop</p>
            <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]">The full collection</h1>
          </div>
          <p className="max-w-md text-lg text-foreground/65">{products.length} products across {categories.length} categories. Socks first, then watches, shoes and everyday accessories. Pay when it arrives.</p>
        </div>
      </section>
      <div className="h-10" />
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense fallback={<div className="container-page"><ProductGridSkeleton /></div>}>
        <ShopClient initialProducts={products} initialCategories={categories} initialCampaigns={campaigns} />
      </Suspense>
      <TrustStrip />
      <Faq />
      <Newsletter />
    </>
  );
}