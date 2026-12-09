"use client";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye, Repeat, ShoppingBag, UserRound, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { StatCard } from "@/components/admin/StatCard";
import { Modal } from "@/components/ui/Modal";
import { downloadCsv } from "@/lib/csv";
import { buildCustomerRows, type CustomerRow } from "@/lib/customers-view";
import { cn, formatDate, formatTaka } from "@/lib/format";
import { timeAgo, variantText } from "@/lib/orders-view";
import { statusLabels, statusTone } from "@/lib/status";
import { customersService } from "@/services/modules/customers.service";
import { ordersService } from "@/services/modules/orders.service";
import { queryKeys } from "@/services/query/query-client";

export default function AdminCustomersPage() {
  const { data: customers = [] } = useQuery({ queryKey: queryKeys.customers, queryFn: customersService.list });
  const { data: orders = [] } = useQuery({ queryKey: queryKeys.orders, queryFn: ordersService.list });
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [open, setOpen] = useState<CustomerRow | null>(null);

  const rows = useMemo(() => buildCustomerRows(customers, orders), [customers, orders]);
  const shown = rows.filter((r) => (!kind || r.kind === kind) && `${r.name} ${r.phone} ${r.email ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const repeat = rows.filter((r) => r.orders.length > 1).length;

  /** One line per customer: good for mailing lists and reports. */
  const exportCustomers = () => downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Name", "Phone", "Email", "Type", "Joined", "Orders", "Total spent (BDT)", "Last order", "Items ordered"],
    ...shown.map((r) => [r.name, r.phone, r.email, r.kind, r.joined?.slice(0, 10), r.orders.length, r.spent, r.lastOrderAt?.slice(0, 10), r.itemsOrdered]),
  ]);

  /** One line per product bought: good for accounting and stock planning. */
  const exportOrders = (list: CustomerRow[], name: string) => downloadCsv(`${name}.csv`, [
    ["Customer", "Phone", "Order number", "Order date", "Status", "Product", "Options", "Quantity", "Unit price", "Line total", "Zone", "Delivery fee", "Coupon discount", "Order total"],
    ...list.flatMap((r) => r.orders.flatMap((o) => o.items.map((i) => [r.name, r.phone, o.orderNumber, o.createdAt.slice(0, 10), statusLabels[o.status], i.name, variantText(i.selectedVariants), i.quantity, i.unitPrice, i.unitPrice * i.quantity, o.zone, o.deliveryFee, o.couponDiscount, o.total]))),
  ]);

  return (
    <>
      <PageHeader title="Customers" text="Everyone who has ordered: accounts and guest buyers."
        action={<div className="flex flex-wrap gap-2"><button onClick={exportOrders.bind(null, shown, `orders-by-customer-${new Date().toISOString().slice(0, 10)}`)} className="btn-outline"><Download size={15} /> Export orders CSV</button>
          <button onClick={exportCustomers} className="btn-primary"><Download size={15} /> Export customers CSV</button></div>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total customers" value={rows.length} icon={Users} />
        <StatCard label="With an account" value={rows.filter((r) => r.kind === "Account").length} icon={UserRound} />
        <StatCard label="Repeat buyers" value={repeat} icon={Repeat} />
        <StatCard label="Average orders each" value={rows.length ? Math.round((orders.length / rows.length) * 10) / 10 : 0} icon={ShoppingBag} />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-border p-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or email" aria-label="Search customers" className="input min-h-10 max-w-sm" />
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by type" className="input min-h-10 w-auto"><option value="">All customers</option><option value="Account">With account</option><option value="Guest">Guests</option></select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-secondary text-xs text-muted"><tr>{["Customer", "Orders", "Spent", "What they ordered", "Last order", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No customers match.</td></tr>}
              {shown.map((r) => (
                <tr key={r.key} className="transition-colors hover:bg-secondary/50">
                  <td className="px-4 py-3"><p className="font-semibold">{r.name} <span className={cn("chip ml-1", r.kind === "Account" ? "bg-blue-100 text-blue-700" : "")}>{r.kind}</span></p><p className="text-xs text-muted">{r.phone}</p></td>
                  <td className="px-4 py-3 font-medium">{r.orders.length}</td>
                  <td className="px-4 py-3">{formatTaka(r.spent)}</td>
                  <td className="max-w-[280px] px-4 py-3 text-xs text-muted"><span className="line-clamp-2">{r.itemsOrdered || "Nothing yet"}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{r.lastOrderAt ? timeAgo(r.lastOrderAt) : "Never"}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => setOpen(r)} className="btn-outline btn-sm"><Eye size={14} /> Show orders</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* A customer's orders: what they bought, order by order */}
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `${open.name}'s orders` : ""} wide>
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary p-4 text-sm">
              <div><p className="font-semibold">{open.name} · {open.phone}</p><p className="text-muted">{open.orders.length} orders · {formatTaka(open.spent)} spent{open.joined ? ` · joined ${formatDate(open.joined)}` : ""}</p></div>
              <button onClick={() => exportOrders([open], `orders-${open.phone}`)} className="btn-outline btn-sm"><Download size={14} /> Export CSV</button>
            </div>
            {open.orders.length === 0 && <p className="text-sm text-muted">No orders yet.</p>}
            <ul className="space-y-3">
              {open.orders.map((o) => (
                <li key={o.id} className="card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-bold">{o.orderNumber}</p><p className="text-xs text-muted">{formatDate(o.createdAt)} · {o.address.upazilaName}, {o.address.districtName}</p></div>
                    <div className="flex items-center gap-3"><span className={cn("chip", statusTone(o.status))}>{statusLabels[o.status]}</span><b>{formatTaka(o.total)}</b></div>
                  </div>
                  <ul className="mt-3 divide-y divide-border border-t border-border text-sm">
                    {o.items.map((i, k) => (
                      <li key={k} className="flex justify-between gap-4 py-2"><span>{i.name} <span className="text-xs text-muted">{variantText(i.selectedVariants)}</span></span><span className="whitespace-nowrap text-muted">{i.quantity} × {formatTaka(i.unitPrice)}</span></li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  );
}
