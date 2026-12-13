"use client";
import { useQuery } from "@tanstack/react-query";
import { AdminCrud, StatusDot, type Field } from "@/components/admin/AdminCrud";
import { productsService } from "@/services/modules/products.service";
import { campaignsService } from "@/services/modules/campaigns.service";
import { queryKeys } from "@/services/query/query-client";
import type { Campaign } from "@/types";

const buildFields = (productOptions: Field["options"]): Field[] => [
  { name: "title", label: "Campaign label", type: "text", required: true, wide: true },
  { name: "productIds", label: "Products in this campaign", type: "picker", noun: "product", options: productOptions },
  { name: "minimumOrderAmount", label: "Minimum order (৳)", type: "number", hint: "0 = no minimum. Checked against the subtotal before any coupon." },
  { name: "startDate", label: "Start date", type: "date" },
  { name: "endDate", label: "End date", type: "date" },
  { name: "active", label: "Active", type: "checkbox" },
];

export default function AdminCampaignsPage() {
  const { data: products = [] } = useQuery({ queryKey: queryKeys.products, queryFn: productsService.list });
  const fields = buildFields(products.map((p) => ({ value: p.id, label: p.name, image: p.images[0] })));
  return (
    <AdminCrud<Campaign>
      title="Free-delivery campaigns" noun="campaign" text="A qualifying product in the cart makes the whole order free of delivery charge." queryKey={queryKeys.campaigns} service={campaignsService} fields={fields}
      columns={[
        { header: "Campaign", cell: (c) => <span className="font-semibold">{c.title}</span> },
        { header: "Products", cell: (c) => `${c.productIds.length} product(s)` },
        { header: "Dates", cell: (c) => `${c.startDate} to ${c.endDate}` },
        { header: "Status", cell: (c) => <StatusDot on={c.active} /> },
      ]}
      blank={() => ({ id: `campaign-${Date.now()}`, title: "", productIds: [], minimumOrderAmount: 0, startDate: new Date().toISOString().slice(0, 10), endDate: "2027-12-31", active: true })}
    />
  );
}
