"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, PackageCheck, Printer, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/AdminShell";
import { Modal } from "@/components/ui/Modal";
import { getZoneLabel } from "@/lib/delivery";
import { cn, formatDate, formatTaka } from "@/lib/format";
import { itemsSummary, timeAgo, variantText } from "@/lib/orders-view";
import { allowedNext, statusLabels, statusTone } from "@/lib/status";
import { ordersService } from "@/services/modules/orders.service";
import { queryKeys } from "@/services/query/query-client";
import type { Order, OrderStatus } from "@/types";

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  // Polls every few seconds so a new customer order appears on the left without a refresh.
  const { data: orders = [], isLoading } = useQuery({ queryKey: queryKeys.orders, queryFn: ordersService.list, refetchInterval: 15000 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [now, setNow] = useState(() => Date.now());

  // Orders placed in another browser tab (same browser) show up straight away too.
  useEffect(() => {
    const onStorage = () => qc.invalidateQueries({ queryKey: queryKeys.orders });
    window.addEventListener("storage", onStorage);
    const tick = setInterval(() => setNow(Date.now()), 30000);
    return () => { window.removeEventListener("storage", onStorage); clearInterval(tick); };
  }, [qc]);

  const selected = orders.find((o) => o.id === selectedId) ?? null;
  const refresh = () => { qc.invalidateQueries({ queryKey: queryKeys.orders }); qc.invalidateQueries({ queryKey: queryKeys.products }); };

  const move = useMutation({
    mutationFn: ({ id, to }: { id: string; to: OrderStatus }) => ordersService.updateStatus(id, to),
    onSuccess: (_o, v) => { refresh(); toast.success(v.to === "order_confirmed" ? "Order confirmed and moved to Processed orders." : "Status updated. Customers see it on tracking."); },
    onError: (e: Error) => toast.error(e.message),
  });
  const addNote = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => ordersService.addNote(id, text),
    onSuccess: () => { refresh(); setNote(""); },
  });

  // LEFT: brand-new orders waiting for you.  RIGHT: everything you have already confirmed or handled.
  const fresh = orders.filter((o) => o.status === "order_placed");
  const handled = orders.filter((o) => o.status !== "order_placed" && (!status || o.status === status) && (!from || o.createdAt.slice(0, 10) >= from) &&
    `${o.orderNumber} ${o.customer.phone} ${o.customer.fullName}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Orders" text="New orders arrive on the left. Confirm one and it moves to the right." />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* ------------------------------------------------ New orders (blue) */}
        <section className="card overflow-hidden border-blue-200">
          <header className="flex items-center justify-between border-b border-blue-100 bg-blue-50 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="relative grid h-9 w-9 place-items-center rounded-full bg-blue-600 text-white"><Inbox size={17} />
                {fresh.length > 0 && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-ping rounded-full bg-blue-400" aria-hidden />}</span>
              <div><h2 className="font-extrabold text-blue-900">New orders</h2><p className="text-xs text-blue-700/80">Waiting for you to confirm</p></div>
            </div>
            <span className="rounded-full bg-blue-600 px-3 py-1 text-sm font-bold text-white">{fresh.length}</span>
          </header>

          <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto">
            {isLoading && <li className="p-8 text-center text-sm text-muted">Loading…</li>}
            {!isLoading && fresh.length === 0 && <li className="p-10 text-center text-sm text-muted">No new orders right now. 🎉<br />New ones appear here automatically.</li>}
            {fresh.map((o) => (
              <li key={o.id} className="space-y-3 border-l-4 border-l-blue-500 p-4 transition-colors hover:bg-blue-50/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <button onClick={() => setSelectedId(o.id)} className="font-bold hover:underline">{o.orderNumber}</button>
                    <p className="text-xs text-muted">{timeAgo(o.createdAt, now)} · {o.customer.fullName} · {o.customer.phone}</p>
                  </div>
                  <span className={cn("chip", statusTone(o.status))}>{statusLabels[o.status]}</span>
                </div>
                <p className="text-sm text-foreground/80">{itemsSummary(o)}</p>
                <div className="flex items-center justify-between text-sm"><span className="text-muted">{o.address.upazilaName}, {o.address.districtName} · {getZoneLabel(o.zone)}</span><b>{formatTaka(o.total)}</b></div>
                <div className="flex gap-2">
                  <button disabled={move.isPending} onClick={() => move.mutate({ id: o.id, to: "order_confirmed" })} className="btn-primary btn-sm flex-1"><Check size={14} /> Confirm order</button>
                  <button onClick={() => setSelectedId(o.id)} className="btn-outline btn-sm">Details</button>
                  <button disabled={move.isPending} onClick={() => confirm(`Cancel ${o.orderNumber}?`) && move.mutate({ id: o.id, to: "cancelled" })} aria-label="Cancel order" className="btn-sm btn rounded-full border border-red-200 text-red-600 hover:bg-red-50"><X size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ------------------------------------------------ Processed orders */}
        <section className="card overflow-hidden">
          <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground"><PackageCheck size={17} /></span>
            <div className="mr-auto"><h2 className="font-extrabold">Processed orders</h2><p className="text-xs text-muted">Confirmed and later · {handled.length} shown</p></div>
          </header>
          <div className="flex flex-wrap gap-2 border-b border-border p-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, name or phone" aria-label="Search orders" className="input min-h-10 min-w-[180px] flex-1" />
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="input min-h-10 w-auto">
              <option value="">All statuses</option>{Object.entries(statusLabels).filter(([k]) => k !== "order_placed").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" className="input min-h-10 w-auto" />
          </div>
          <div className="max-h-[62vh] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="sticky top-0 bg-secondary text-xs text-muted"><tr>{["Order", "Customer", "Total", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {handled.length === 0 && !isLoading && <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">No orders match.</td></tr>}
                {handled.map((o) => (
                  <tr key={o.id} onClick={() => setSelectedId(o.id)} className="cursor-pointer transition-colors hover:bg-secondary/60">
                    <td className="px-4 py-3"><p className="font-semibold">{o.orderNumber}</p><p className="text-xs text-muted">{formatDate(o.createdAt)}</p></td>
                    <td className="px-4 py-3">{o.customer.fullName}<br /><span className="text-xs text-muted">{itemsSummary(o, 1)}</span></td>
                    <td className="px-4 py-3 font-medium">{formatTaka(o.total)}</td>
                    <td className="px-4 py-3"><span className={cn("chip whitespace-nowrap", statusTone(o.status))}>{statusLabels[o.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <OrderModal order={selected} onClose={() => setSelectedId(null)} move={(id, to) => move.mutate({ id, to })} moving={move.isPending}
        note={note} setNote={setNote} addNote={(id, text) => addNote.mutate({ id, text })} />
    </>
  );
}

function OrderModal({ order, onClose, move, moving, note, setNote, addNote }: {
  order: Order | null; onClose: () => void; move: (id: string, to: OrderStatus) => void; moving: boolean;
  note: string; setNote: (v: string) => void; addNote: (id: string, text: string) => void;
}) {
  return (
    <Modal open={Boolean(order)} onClose={onClose} title={order?.orderNumber ?? ""} wide>
      {order && (
        <div className="space-y-6">
          {/* Printable invoice (only this block prints) */}
          <div id="invoice" className="space-y-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><div><p className="text-base font-bold">Invoice {order.orderNumber}</p><p className="text-muted">{formatDate(order.createdAt)} · Cash on delivery</p></div><span className={cn("chip self-start", statusTone(order.status))}>{statusLabels[order.status]}</span></div>
            <div><p className="font-semibold">{order.customer.fullName} · {order.customer.phone}</p>
              <p className="text-muted">{order.address.fullAddress}, {order.address.area}, {order.address.upazilaName}, {order.address.districtName}, {order.address.divisionName}</p>
              {order.address.instructions && <p className="text-muted">Note: {order.address.instructions}</p>}</div>
            <table className="w-full"><tbody className="divide-y divide-border">
              {order.items.map((i, k) => (
                <tr key={k}><td className="py-2">{i.name}<br /><span className="text-xs text-muted">{variantText(i.selectedVariants)}</span></td><td className="py-2 text-center">× {i.quantity}</td><td className="py-2 text-right">{formatTaka(i.unitPrice * i.quantity)}</td></tr>
              ))}
            </tbody></table>
            <div className="ml-auto max-w-xs space-y-1">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span>{formatTaka(order.subtotal)}</div>
              {order.couponDiscount > 0 && <div className="flex justify-between"><span className="text-muted">Coupon {order.couponCode}</span>-{formatTaka(order.couponDiscount)}</div>}
              <div className="flex justify-between"><span className="text-muted">Delivery ({getZoneLabel(order.zone)})</span>{formatTaka(order.deliveryFee)}</div>
              {order.freeDeliveryDiscount > 0 && <div className="flex justify-between"><span className="text-muted">Free delivery</span>-{formatTaka(order.freeDeliveryDiscount)}</div>}
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span>{formatTaka(order.total)}</div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold">Update status</h3>
            <div className="flex flex-wrap gap-2">
              {allowedNext(order.status).length === 0 && <p className="text-sm text-muted">No further changes possible.</p>}
              {allowedNext(order.status).map((s) => (
                <button key={s} disabled={moving} onClick={() => move(order.id, s)}
                  className={s === "cancelled" || s === "returned" ? "btn-sm btn rounded-full border border-red-200 text-red-600 hover:bg-red-50" : "btn-primary btn-sm"}>
                  {s === "cancelled" ? "Cancel order" : s === "returned" ? "Mark returned" : `Mark ${statusLabels[s].toLowerCase()}`}
                </button>
              ))}
              <button onClick={() => window.print()} className="btn-outline btn-sm ml-auto"><Printer size={14} /> Print invoice</button>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold">History</h3>
            <ol className="space-y-1.5 text-xs text-muted">{order.statusHistory.map((h, i) => <li key={i}><span className={cn("chip mr-2", statusTone(h.status))}>{statusLabels[h.status]}</span>{new Date(h.at).toLocaleString("en-GB")} · {h.actor}</li>)}</ol>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold">Internal notes</h3>
            <ul className="mb-2 space-y-1 text-sm text-muted">{order.notes.map((n, i) => <li key={i}>• {n}</li>)}</ul>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); note.trim() && addNote(order.id, note.trim()); }}>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (staff only)" aria-label="Internal note" className="input" /><button className="btn-outline">Add</button>
            </form>
          </div>
        </div>
      )}
    </Modal>
  );
}