"use client";
import { AdminCrud, StatusDot, Thumb, type Field } from "@/components/admin/AdminCrud";
import { categoriesService } from "@/services/modules/categories.service";
import { queryKeys } from "@/services/query/query-client";
import type { Category } from "@/types";

const fields: Field[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "image", label: "Category image", type: "image" },
  { name: "sortOrder", label: "Display order", type: "number" },
  { name: "description", label: "Description", type: "richtext" },
  { name: "active", label: "Active", type: "checkbox" },
  { name: "seo.title", label: "SEO title", type: "text" },
  { name: "seo.description", label: "SEO description", type: "text" },
];

export default function AdminCategoriesPage() {
  return (
    <AdminCrud<Category>
      title="Categories" noun="category" queryKey={queryKeys.categories} service={categoriesService} fields={fields}
      columns={[
        { header: "Category", cell: (c) => <div className="flex items-center gap-3"><Thumb src={c.image} alt={c.name} /><span className="font-semibold">{c.name}</span></div> },
        { header: "Order", cell: (c) => c.sortOrder },
        { header: "Status", cell: (c) => <StatusDot on={c.active} /> },
      ]}
      blank={() => ({ id: `cat-${Date.now()}`, name: "", slug: "", description: "", image: "", sortOrder: 99, active: true })}
    />
  );
}
