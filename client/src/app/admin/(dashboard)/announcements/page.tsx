"use client";
import { AdminCrud, StatusDot, type Field } from "@/components/admin/AdminCrud";
import { announcementsService } from "@/services/modules/announcements.service";
import { queryKeys } from "@/services/query/query-client";
import type { Announcement } from "@/types";

const fields: Field[] = [
  { name: "text", label: "Message", type: "text", required: true, hint: "Shown in the scrolling bar at the very top of the store." },
  { name: "link", label: "Link (optional)", type: "text", hint: "Where the message goes when clicked, e.g. /shop?freeDelivery=1" },
  { name: "position", label: "Order", type: "number", hint: "Smaller numbers appear first." },
  { name: "active", label: "Show in the top bar", type: "checkbox" },
];

export default function AdminTopBarPage() {
  return (
    <AdminCrud<Announcement>
      title="Top bar" noun="message" text="The scrolling messages above the store's navigation bar." queryKey={queryKeys.announcements} service={announcementsService} fields={fields}
      columns={[
        { header: "Message", cell: (a) => <span className="font-semibold">{a.text}</span> },
        { header: "Link", cell: (a) => a.link ?? <span className="text-muted">None</span> },
        { header: "Order", cell: (a) => a.position },
        { header: "Status", cell: (a) => <StatusDot on={a.active} yes="Showing" no="Hidden" /> },
      ]}
      blank={() => ({ id: `ann-${Date.now()}`, text: "", active: true, position: 99 })}
    />
  );
}
