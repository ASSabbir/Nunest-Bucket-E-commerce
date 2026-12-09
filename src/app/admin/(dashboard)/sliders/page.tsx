"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp } from "lucide-react";
import { AdminCrud, StatusDot, Thumb, type Field } from "@/components/admin/AdminCrud";
import { slidersService } from "@/services/modules/sliders.service";
import { queryKeys } from "@/services/query/query-client";
import type { Slider } from "@/types";

const placements = [
  { value: "main", label: "Main banner (big)" },
  { value: "side-top", label: "Side banner, top (small)" },
  { value: "side-bottom", label: "Side banner, bottom (small)" },
  { value: "poster", label: "Tall poster, left (image only)" },
];
const placementLabel = (p?: string) => placements.find((x) => x.value === (p ?? "main"))?.label ?? "Main banner (big)";

const fields: Field[] = [
  { section: "Where it shows", name: "placement", label: "Banner area", type: "select", options: placements, hint: "The big banner, the two small sliders beside it, or the tall poster on the left." },
  { name: "title", label: "Internal name", type: "text", required: true, hint: "Only you see this." },
  { section: "Words (not used by the tall poster)", name: "heading", label: "Heading", type: "text" },
  { name: "subtitle", label: "Subtitle", type: "textarea", hint: "One short line works best, especially on the small banners." },
  { name: "ctaText", label: "Button text", type: "text" },
  { name: "ctaUrl", label: "Button link", type: "text", hint: "Example: /shop?freeDelivery=1. On the poster, the whole picture links here (optional)." },
  { section: "Pictures", name: "desktopImage", label: "Desktop image (main 1600×900 · side 900×600 · poster 1080×1920)", type: "image" },
  { name: "mobileImage", label: "Mobile image (main 800×1000 · side 800×600 · poster 1080×1920)", type: "image" },
  { section: "Schedule", name: "position", label: "Order inside its area", type: "number", hint: "Smaller numbers come first." },
  { name: "startDate", label: "Start date", type: "date" },
  { name: "endDate", label: "End date", type: "date" },
  { name: "active", label: "Active", type: "checkbox" },
];

export default function AdminSlidersPage() {
  const qc = useQueryClient();
  const { data: slides = [] } = useQuery({ queryKey: queryKeys.sliders, queryFn: slidersService.list });

  // Swap the order numbers of two neighbouring slides in the SAME banner area.
  const move = async (s: Slider, dir: -1 | 1) => {
    const group = slides.filter((x) => (x.placement ?? "main") === (s.placement ?? "main")).sort((a, b) => a.position - b.position);
    const other = group[group.findIndex((x) => x.id === s.id) + dir];
    if (!other) return;
    await Promise.all([slidersService.save({ ...s, position: other.position }), slidersService.save({ ...other, position: s.position })]);
    qc.invalidateQueries({ queryKey: queryKeys.sliders });
  };

  return (
    <AdminCrud<Slider>
      title="Hero sliders" noun="slide" text="The big banner and the two small side banners on the homepage. Only active slides inside their dates show." queryKey={queryKeys.sliders} service={slidersService} fields={fields}
      columns={[
        { header: "Slide", cell: (s) => <div className="flex items-center gap-3"><Thumb src={s.desktopImage} alt={s.heading} /><div><p className="font-semibold">{s.title}</p><p className="text-xs text-muted">{s.heading}</p></div></div> },
        { header: "Area", cell: (s) => <span className={`chip ${(s.placement ?? "main") === "main" ? "bg-primary text-primary-foreground" : ""}`}>{placementLabel(s.placement)}</span> },
        { header: "Order", cell: (s) => (
          <span className="inline-flex items-center gap-1">{s.position}
            <button onClick={() => move(s, -1)} aria-label="Move up" className="rounded p-1 hover:bg-secondary"><ArrowUp size={14} /></button>
            <button onClick={() => move(s, 1)} aria-label="Move down" className="rounded p-1 hover:bg-secondary"><ArrowDown size={14} /></button>
          </span>) },
        { header: "Dates", cell: (s) => `${s.startDate} to ${s.endDate}` },
        { header: "Status", cell: (s) => <StatusDot on={s.active} /> },
      ]}
      blank={() => ({
        id: `slide-${Date.now()}`, title: "", heading: "", subtitle: "", desktopImage: "", mobileImage: "",
        ctaText: "Shop now", ctaUrl: "/shop", position: 99, startDate: new Date().toISOString().slice(0, 10), endDate: "2027-12-31", active: true, placement: "main",
      })}
    />
  );
}