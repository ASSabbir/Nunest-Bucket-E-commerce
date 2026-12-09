"use client";
import { useQuery } from "@tanstack/react-query";
import { Banknote, Percent, Repeat, ShoppingBag, ShoppingCart, Tag, Truck, TrendingUp, Users } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { StatCard } from "@/components/admin/StatCard";
import { ColumnChart, HBarChart, PieBreakdown, RevenueAreaChart, StatusChart } from "@/components/admin/charts";
import { formatTaka } from "@/lib/format";
import { analyticsService, type Range } from "@/services/modules/analytics.service";

const ranges: { id: Range; label: string }[] = [{ id: "7d", label: "7 days" }, { id: "30d", label: "30 days" }, { id: "90d", label: "90 days" }, { id: "all", label: "All time" }];

const Panel = ({ title, hint, children, className = "" }: { title: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <section className={`card p-5 ${className}`}><h2 className="font-bold">{title}</h2>{hint && <p className="mb-3 text-xs text-muted">{hint}</p>}<div className={hint ? "" : "mt-4"}>{children}</div></section>
);

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState<Range>("all");
  const { data } = useQuery({ queryKey: ["analytics", range], queryFn: () => analyticsService.getSummary(range), refetchInterval: 8000 });
  if (!data) return <div className="skeleton h-96 rounded-xl" />;
  const t = data.totals, ins = data.insights;

  return (
    <>
      <PageHeader title="Analytics" text="Calculated from your demo orders."
        action={<div className="inline-flex rounded-full border border-border bg-background p-1" role="tablist" aria-label="Period">
          {ranges.map((r) => <button key={r.id} role="tab" aria-selected={range === r.id} onClick={() => setRange(r.id)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${range === r.id ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground"}`}>{r.label}</button>)}
        </div>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Revenue" value={t.revenue} prefix="৳" icon={Banknote} />
        <StatCard label="Orders" value={t.orders} icon={ShoppingCart} />
        <StatCard label="Average order value" value={t.averageOrderValue} prefix="৳" icon={TrendingUp} />
        <StatCard label="Units sold" value={t.unitsSold} icon={ShoppingBag} />
        <StatCard label="Delivered rate" value={t.deliveredRate} suffix="%" icon={Truck} />
        <StatCard label="Cancellation rate" value={t.cancellationRate} suffix="%" icon={Percent} />
        <StatCard label="Repeat customers" value={t.repeatRate} suffix="%" icon={Repeat} />
        <StatCard label="Discounts given" value={t.couponDiscount} prefix="৳" icon={Tag} />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-primary p-5 text-primary-foreground sm:grid-cols-2 lg:grid-cols-4">
        {[["Best sales day", ins.bestDay], ["Busiest hour", ins.busiestHour], ["Top product", ins.topProduct], ["Top district", ins.topDistrict]].map(([k, v]) => (
          <div key={k}><p className="text-xs text-primary-foreground/60">{k}</p><p className="mt-1 font-heading text-lg font-bold">{v}</p></div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Panel title="Revenue over time" className="lg:col-span-2"><RevenueAreaChart data={data.revenueByDay} /></Panel>
        <Panel title="Orders by status"><StatusChart data={data.statusCounts} /></Panel>

        <Panel title="Top products by revenue" className="lg:col-span-2" hint="Units sold and money earned">
          <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Product</th><th>Units</th><th className="text-right">Revenue</th></tr></thead>
            <tbody className="divide-y divide-border">{data.topProducts.slice(0, 8).map((p) => <tr key={p.name}><td className="py-2.5 font-medium">{p.name}</td><td>{p.units}</td><td className="text-right">{formatTaka(p.revenue)}</td></tr>)}</tbody>
          </table></div>
        </Panel>
        <Panel title="Revenue by category"><HBarChart data={data.categorySales} currency /></Panel>

        <Panel title="Orders by delivery zone"><PieBreakdown data={data.zoneBreakdown} /></Panel>
        <Panel title="Top districts"><HBarChart data={data.districtBreakdown} color="#171717" /></Panel>
        <Panel title="New vs returning buyers"><PieBreakdown data={data.customerMix} /></Panel>

        <Panel title="When customers order" hint="Orders by hour of day" className="lg:col-span-2"><ColumnChart data={data.hourly} /></Panel>
        <Panel title="Orders by division"><HBarChart data={data.divisionBreakdown} color="#2563EB" /></Panel>

        <Panel title="Low stock" hint="Fewer than 10 left">
          {data.lowStock.length === 0 ? <p className="text-sm text-muted">All products are well stocked.</p> : (
            <ul className="divide-y divide-border text-sm">{data.lowStock.map((p) => <li key={p.id} className="flex justify-between py-2.5"><span>{p.name}</span><b className={p.stock === 0 ? "text-red-600" : "text-amber-600"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</b></li>)}</ul>
          )}
        </Panel>
        <Panel title="Coupons">
          <ul className="divide-y divide-border text-sm">{data.couponPerformance.map((c) => <li key={c.code} className="flex justify-between gap-3 py-2.5"><b>{c.code}</b><span className="text-right text-muted">{c.ordersInPeriod} orders · {formatTaka(c.discountGiven)} off<br /><span className="text-xs">{c.used}/{c.limit} used overall</span></span></li>)}</ul>
        </Panel>
        <Panel title="Free-delivery campaigns">
          <ul className="divide-y divide-border text-sm">{data.campaignPerformance.map((c) => <li key={c.title} className="flex justify-between gap-3 py-2.5"><span>{c.title}<br /><span className="text-xs text-muted">{c.live ? "Live now" : "Ended"}</span></span><span className="text-right text-muted">{c.orders} orders<br /><span className="text-xs">{formatTaka(c.savings)} delivery waived</span></span></li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
