"use client";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Banknote, CheckCircle2, Clock, Inbox, Package, ShoppingCart, Users, XCircle } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/admin/AdminShell";
import { StatCard } from "@/components/admin/StatCard";
import { CategoryChart, RevenueAreaChart, StatusChart } from "@/components/admin/charts";
import { cn, formatTaka } from "@/lib/format";
import { itemsSummary, timeAgo } from "@/lib/orders-view";
import { statusLabels, statusTone } from "@/lib/status";
import { analyticsService } from "@/services/modules/analytics.service";

const Card = ({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={cn("card p-5", className)}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-base font-bold">{title}</h2>{action}</div>{children}</section>
);

export default function AdminOverviewPage() {
  const { data } = useQuery({ queryKey: ["analytics", "all"], queryFn: () => analyticsService.getSummary("all"), refetchInterval: 6000 });
  if (!data) return <div className="skeleton h-96 rounded-xl" />;
  const t = data.totals;

  return (
    <>
      <PageHeader title="Overview" text="A quick look at your store. Figures come from demo data." />

      {/* Things that need you */}
      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <Link href="/admin/orders" className={cn("group flex items-center justify-between gap-4 rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg", t.newOrders ? "border-blue-200 bg-blue-50" : "border-border bg-background")}>
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-full bg-blue-600 text-white"><Inbox size={22} /></span>
            <div><p className="font-heading text-3xl font-extrabold">{t.newOrders}</p><p className="text-sm text-muted">new {t.newOrders === 1 ? "order" : "orders"} to confirm</p></div></div>
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/admin/analytics" className={cn("group flex items-center justify-between gap-4 rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg", data.lowStock.length ? "border-amber-200 bg-amber-50" : "border-border")}>
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-full bg-amber-500 text-white"><AlertTriangle size={22} /></span>
            <div><p className="font-heading text-3xl font-extrabold">{data.lowStock.length}</p><p className="text-sm text-muted">products low on stock</p></div></div>
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/admin/couriers" className="group flex items-center justify-between gap-4 rounded-2xl border border-border p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"><Clock size={22} /></span>
            <div><p className="font-heading text-3xl font-extrabold">{t.pending}</p><p className="text-sm text-muted">orders in progress</p></div></div>
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total orders" value={t.orders} icon={ShoppingCart} />
        <StatCard label="Revenue (demo)" value={t.revenue} prefix="৳" icon={Banknote} />
        <StatCard label="Products" value={t.products} icon={Package} />
        <StatCard label="Customers" value={t.buyers} icon={Users} />
        <StatCard label="Completed" value={t.completed} icon={CheckCircle2} />
        <StatCard label="Cancelled" value={t.cancelled} icon={XCircle} />
        <StatCard label="Average order" value={t.averageOrderValue} prefix="৳" icon={Banknote} />
        <StatCard label="Units sold" value={t.unitsSold} icon={Package} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card title="Revenue over time" className="lg:col-span-2"><RevenueAreaChart data={data.revenueByDay} /></Card>
        <Card title="Orders by status"><StatusChart data={data.statusCounts} /></Card>
        <Card title="Revenue by category"><CategoryChart data={data.categorySales} /></Card>
        <Card title="Best-selling products">
          <ul className="divide-y divide-border text-sm">{data.bestSellers.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2.5"><span>{p.name}</span><span className="whitespace-nowrap text-muted">{p.sold} sold</span></li>)}</ul>
        </Card>
        <Card title="Recent orders" action={<Link href="/admin/orders" className="text-sm font-medium underline">View all</Link>}>
          <ul className="divide-y divide-border text-sm">
            {data.recentOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0"><p className="font-semibold">{o.orderNumber}</p><p className="truncate text-xs text-muted">{itemsSummary(o, 1)} · {timeAgo(o.createdAt)}</p></div>
                <div className="text-right"><p className="font-medium">{formatTaka(o.total)}</p><span className={cn("chip", statusTone(o.status))}>{statusLabels[o.status]}</span></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
