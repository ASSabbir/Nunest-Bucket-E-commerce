"use client";
import { useQuery } from "@tanstack/react-query";
import { AdminCrud, StatusDot, type Field } from "@/components/admin/AdminCrud";
import { formatTaka } from "@/lib/format";
import { categoriesService } from "@/services/modules/categories.service";
import { productsService } from "@/services/modules/products.service";
import { couponsService } from "@/services/modules/coupons.service";
import { queryKeys } from "@/services/query/query-client";
import type { Coupon } from "@/types";

const buildFields = (products: Field["options"], categories: Field["options"]): Field[] => [
  { name: "code", label: "Code", type: "text", required: true },
  { name: "type", label: "Type", type: "select", options: [{ value: "percentage", label: "Percentage (%)" }, { value: "fixed", label: "Fixed amount (৳)" }] },
  { name: "value", label: "Value", type: "number", required: true },
  { name: "minimumOrder", label: "Minimum order (৳)", type: "number" },
  { name: "maximumDiscount", label: "Maximum discount (৳)", type: "number", hint: "0 = no cap." },
  { name: "usageLimit", label: "Usage limit", type: "number" },
  { name: "startDate", label: "Start date", type: "date" },
  { name: "endDate", label: "Expiry date", type: "date" },
  { section: "Limit to certain items (optional)", name: "restrictions.categoryIds", label: "Only these categories", type: "picker", noun: "category", options: categories },
  { name: "restrictions.productIds", label: "Only these products", type: "picker", noun: "product", options: products },
  { name: "active", label: "Active", type: "checkbox" },
];

export default function AdminCouponsPage() {
  const { data: products = [] } = useQuery({ queryKey: queryKeys.products, queryFn: productsService.list });
  const { data: categories = [] } = useQuery({ queryKey: queryKeys.categories, queryFn: categoriesService.list });
  const fields = buildFields(products.map((p) => ({ value: p.id, label: p.name, image: p.images[0] })), categories.map((c) => ({ value: c.id, label: c.name })));
  return (
    <AdminCrud<Coupon>
      title="Coupons" noun="coupon" queryKey={queryKeys.coupons} service={couponsService} fields={fields}
      columns={[
        { header: "Code", cell: (c) => <b>{c.code}</b> },
        { header: "Discount", cell: (c) => (c.type === "percentage" ? `${c.value}%` : formatTaka(c.value)) },
        { header: "Min order", cell: (c) => formatTaka(c.minimumOrder) },
        { header: "Used", cell: (c) => `${c.usedCount} / ${c.usageLimit}` },
        { header: "Expires", cell: (c) => c.endDate },
        { header: "Status", cell: (c) => <StatusDot on={c.active} /> },
      ]}
      blank={() => ({ id: `cpn-${Date.now()}`, code: "", type: "percentage", value: 10, minimumOrder: 0, maximumDiscount: 0, usageLimit: 100, usedCount: 0, startDate: new Date().toISOString().slice(0, 10), endDate: "2027-12-31", active: true })}
      beforeSave={(c) => ({ ...c, code: c.code.trim().toUpperCase() })}
    />
  );
}
