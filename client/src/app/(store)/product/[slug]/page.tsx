import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreNotice } from "@/components/storefront/StoreNotice";
import { ProductDetail } from "@/components/storefront/ProductDetail";
import { siteUrl } from "@/config/seo";
import { isApiMode } from "@/lib/catalog";
import { safe } from "@/lib/safe";
import { stripHtml } from "@/lib/sanitize";
import { unitPrice } from "@/lib/pricing";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

// Pre-build a static page for every product we know about at build time.
export async function generateStaticParams() {
  return ((await safe(productsService.listPublished())) ?? []).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await safe(productsService.getBySlug(slug));
  if (!product) return { title: "Product" };
  const title = product.seo?.title ?? product.name;
  const description = product.seo?.description || stripHtml(product.description);
  return {
    title, description, alternates: { canonical: `/product/${slug}` },
    openGraph: { title, description, type: "website", url: `/product/${slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, productsOrNull, categoriesOrNull] = await Promise.all([
    safe(productsService.getBySlug(slug)), safe(productsService.listPublished()), safe(categoriesService.listActive()),
  ]);
  // Backend offline or too slow: say so politely (a 404 would wrongly say the product does not exist).
  if (product === null || productsOrNull === null || categoriesOrNull === null) return <StoreNotice full />;
  const products = productsOrNull, categories = categoriesOrNull;
  if (!product && isApiMode) notFound();

  // Structured data. Ratings are demo content, so they are deliberately NOT included.
  const category = categories.find((c) => c.id === product?.categoryId);
  const jsonLd = product && [
    {
      "@context": "https://schema.org", "@type": "Product", name: product.name, description: stripHtml(product.description),
      sku: product.id, url: `${siteUrl}/product/${product.slug}`,
      offers: {
        "@type": "Offer", priceCurrency: "BDT", price: unitPrice(product),
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: category?.name ?? "Shop", item: `${siteUrl}${category ? `/category/${category.slug}` : "/shop"}` },
        { "@type": "ListItem", position: 3, name: product.name },
      ],
    },
  ];

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <ProductDetail slug={slug} initialProducts={products} initialCategories={categories} />
    </>
  );
}