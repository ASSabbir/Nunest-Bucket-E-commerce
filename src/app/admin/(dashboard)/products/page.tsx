"use client";
import { useQuery } from "@tanstack/react-query";
import { AdminCrud, StatusDot, Thumb, type Field } from "@/components/admin/AdminCrud";
import { Price } from "@/components/ui/Price";
import { slugify } from "@/lib/format";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
import { queryKeys } from "@/services/query/query-client";
import type { Product } from "@/types";

export default function AdminProductsPage() {
  const { data: categories = [] } = useQuery({ queryKey: queryKeys.categories, queryFn: categoriesService.list });
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "-";

  const fields: Field[] = [
    { section: "Basic information", name: "name", label: "Product name", type: "text", required: true },
    { name: "categoryId", label: "Category", type: "select", options: categories.map((c) => ({ value: c.id, label: c.name })) },
    { name: "status", label: "Status", type: "select", options: [{ value: "active", label: "Published" }, { value: "draft", label: "Draft (hidden from the shop)" }] },
    { name: "description", label: "Description", type: "richtext", hint: "Use the toolbar for headings, lists, bold text and links." },

    { section: "Pricing and stock", name: "price", label: "Price (৳)", type: "number", required: true },
    { name: "salePrice", label: "Sale price (৳)", type: "number", hint: "Leave empty for no sale." },
    { name: "stock", label: "Stock quantity", type: "number", required: true },

    { section: "Photos and videos", name: "images", label: "Product images", type: "images" },
    { name: "videos", label: "Video paths", type: "list", hint: "Optional, comma-separated, e.g. /videos/socks.mp4." },

    { section: "Variants", name: "variants", label: "Options shoppers can choose", type: "variants" },
    { section: "Details", name: "specifications", label: "Specifications", type: "specs" },

    { section: "Shop placement", name: "isFeatured", label: "Featured", type: "checkbox", hint: "Shows in the Featured row on the homepage." },
    { name: "isBestSeller", label: "Best seller", type: "checkbox", hint: "Shows in Best sellers." },
    { name: "isNewArrival", label: "New arrival", type: "checkbox", hint: "Shows in New arrivals." },
    { name: "isFreeDelivery", label: "Free-delivery eligible", type: "checkbox", hint: "Add this product to a campaign to apply it." },

    { section: "Search engines", name: "seo.title", label: "SEO title", type: "text" },
    { name: "seo.description", label: "SEO description", type: "textarea", hint: "Plain text shown in search results." },
  ];

  return (
    <AdminCrud<Product>
      title="Products" noun="product" text="Add, edit, publish and duplicate products." queryKey={queryKeys.products} service={productsService} fields={fields}
      columns={[
        { header: "Product", cell: (p) => <div className="flex items-center gap-3"><Thumb src={p.images[0] ?? ""} alt={p.name} /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{categoryName(p.categoryId)}</p></div></div> },
        { header: "Price", cell: (p) => <Price price={p.price} salePrice={p.salePrice} /> },
        { header: "Stock", cell: (p) => <span className={p.stock === 0 ? "font-semibold text-danger" : p.stock < 10 ? "font-semibold text-amber-600" : ""}>{p.stock === 0 ? "Out of stock" : p.stock}</span> },
        { header: "Shown in", cell: (p) => <span className="flex flex-wrap gap-1">{[p.isFeatured && "Featured", p.isBestSeller && "Best seller", p.isNewArrival && "New"].filter(Boolean).map((t) => <span key={String(t)} className="chip">{t}</span>)}</span> },
        { header: "Status", cell: (p) => <StatusDot on={p.status === "active"} yes="Published" no="Draft" /> },
      ]}
      blank={() => ({
        id: `prod-${Date.now()}`, slug: "", name: "", categoryId: categories[0]?.id ?? "", description: "", specifications: [],
        price: 0, stock: 0, images: [], videos: [], variants: [], isFeatured: false, isBestSeller: false,
        isNewArrival: true, isFreeDelivery: false, status: "active", rating: 0, reviews: [], sold: 0, createdAt: new Date().toISOString().slice(0, 10),
      })}
    />
  );
}
