import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/common/ProductImage";
import { StoreNotice } from "@/components/storefront/StoreNotice";
import { safe } from "@/lib/safe";
import { stripHtml } from "@/lib/sanitize";
import { categoriesService } from "@/services/modules/categories.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
export const metadata: Metadata = { title: "All categories", description: "Socks, watches, shoes, accessories and more.", alternates: { canonical: "/categories" } };

export default async function CategoriesPage() {
  const loaded = await safe(categoriesService.listActive());
  if (loaded === null) return <StoreNotice full />; // backend offline or too slow
  const categories = loaded;
  return (
    <div className="container-page py-10 pb-20">
      <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">Categories</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="group">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-secondary"><ProductImage src={c.image} alt={c.name} sizes="(min-width:1024px) 33vw, 100vw" /></div>
            <h2 className="mt-3 text-xl font-bold group-hover:underline">{c.name}</h2>
            <p className="line-clamp-2 text-sm text-muted">{stripHtml(c.description)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}