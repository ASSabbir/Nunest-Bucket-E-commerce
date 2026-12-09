"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plug, RefreshCw, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/AdminShell";
import { Modal } from "@/components/ui/Modal";
import { cn, formatDate } from "@/lib/format";
import { couriersService, parcelSteps } from "@/services/modules/couriers.service";
import { ordersService } from "@/services/modules/orders.service";
import { queryKeys } from "@/services/query/query-client";
import type { CourierProvider } from "@/types";

const providers: { id: CourierProvider; name: string; keys: string }[] = [
  { id: "steadfast", name: "Steadfast", keys: "STEADFAST_API_KEY, STEADFAST_SECRET_KEY" },
  { id: "pathao", name: "Pathao Courier", keys: "PATHAO_CLIENT_ID, PATHAO_CLIENT_SECRET, PATHAO_USERNAME, PATHAO_PASSWORD, PATHAO_STORE_ID" },
  { id: "redx", name: "RedX", keys: "REDX_ACCESS_TOKEN, REDX_DEFAULT_AREA, REDX_DEFAULT_AREA_ID" },
];

export default function AdminCouriersPage() {
  const qc = useQueryClient();
  const { data: shipments = [] } = useQuery({ queryKey: queryKeys.shipments, queryFn: couriersService.list });
  const { data: orders = [] } = useQuery({ queryKey: queryKeys.orders, queryFn: ordersService.list });
  const { data: connected } = useQuery({ queryKey: ["courier-connected"], queryFn: couriersService.connected });
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [provider, setProvider] = useState<CourierProvider>("steadfast");
  const live = Boolean(connected?.[provider]);

  // Confirmed orders that do not have a parcel yet.
  const shippable = orders.filter((o) => ["order_confirmed", "processing", "ready_for_shipment"].includes(o.status) && !shipments.some((s) => s.orderId === o.id));
  const refresh = () => { qc.invalidateQueries({ queryKey: queryKeys.shipments }); qc.invalidateQueries({ queryKey: queryKeys.orders }); };

  const create = useMutation({
    mutationFn: () => couriersService.createParcel(orders.find((o) => o.id === orderId)!, provider, live),
    onSuccess: (s) => { refresh(); setOpen(false); toast.success(s.live ? `Parcel booked with ${provider}: ${s.consignmentId}` : "Parcel created (simulated)."); },
    onError: (e: Error) => toast.error(e.message),
  });
  const advance = useMutation({ mutationFn: couriersService.advance, onSuccess: refresh });
  const track = useMutation({
    mutationFn: couriersService.refresh,
    onSuccess: () => { refresh(); toast.success("Status updated from the courier."); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader title="Couriers" text="Book parcels and follow them. Connected couriers use their real API; the rest are simulated."
        action={<button className="btn-primary" onClick={() => { setOrderId(shippable[0]?.id ?? ""); setOpen(true); }}><Truck size={16} /> Create parcel</button>} />

      {/* Connection status */}
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {providers.map((p) => {
          const on = connected?.[p.id];
          return (
            <div key={p.id} className={cn("card p-5", on && "border-emerald-300 bg-emerald-50/50")}>
              <div className="flex items-center justify-between"><h2 className="font-bold">{p.name}</h2>
                <span className={cn("chip", on ? "bg-emerald-100 text-emerald-700" : "")}><Plug size={12} className="mr-1" />{on ? "Connected" : "Simulated"}</span></div>
              {!on && <p className="mt-2 text-xs text-muted">To go live, add <code className="rounded bg-secondary px-1">{p.keys}</code> to <code className="rounded bg-secondary px-1">.env.local</code> and restart.</p>}
              {on && <p className="mt-2 text-xs text-muted">Real parcels are booked and tracked through {p.name}.</p>}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shipments.length === 0 && <p className="text-sm text-muted">No parcels yet. Confirm an order, then use “Create parcel”.</p>}
        {shipments.map((s) => {
          const order = orders.find((o) => o.id === s.orderId);
          const done = s.trackingStatus === "Delivered";
          const next = parcelSteps[parcelSteps.findIndex((p) => p.label === s.trackingStatus) + 1]?.label;
          return (
            <article key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-bold">{order?.orderNumber ?? s.orderId}</p>
                  <p className="text-sm text-muted">{providers.find((p) => p.id === s.provider)?.name} · {s.consignmentId}</p></div>
                <span className="chip whitespace-nowrap">{s.trackingStatus}</span>
              </div>
              {s.live && <span className="mt-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Live booking</span>}
              <ol className="mt-4 space-y-1 border-l border-border pl-4 text-xs text-muted">{s.history.map((h, i) => <li key={i}>{formatDate(h.at)}: {h.status}</li>)}</ol>
              {s.live ? (
                <button disabled={done || track.isPending} onClick={() => track.mutate(s)} className="btn-outline btn-sm mt-4"><RefreshCw size={14} className={track.isPending ? "animate-spin" : ""} /> Refresh status</button>
              ) : (
                <button disabled={done || advance.isPending} onClick={() => advance.mutate(s)} className="btn-outline btn-sm mt-4">{done ? "Delivered" : `Move to “${next}”`}</button>
              )}
            </article>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create parcel">
        <div className="space-y-4">
          <div><label className="label" htmlFor="co">Order</label>
            <select id="co" className="input" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
              {shippable.length === 0 && <option value="">No confirmed orders without a parcel</option>}
              {shippable.map((o) => <option key={o.id} value={o.id}>{o.orderNumber} · {o.customer.fullName}</option>)}
            </select>
            <p className="mt-1 text-xs text-muted">Confirm the order first in Orders.</p></div>
          <div><label className="label" htmlFor="cp">Courier</label>
            <select id="cp" className="input" value={provider} onChange={(e) => setProvider(e.target.value as CourierProvider)}>{providers.map((p) => <option key={p.id} value={p.id}>{p.name} {connected?.[p.id] ? "(connected)" : "(simulated)"}</option>)}</select></div>
          <p className={cn("rounded-lg px-3 py-2 text-xs", live ? "bg-emerald-50 text-emerald-800" : "bg-secondary text-muted")}>{live ? "This books a REAL parcel with the courier." : "Simulation only: no real parcel is booked."}</p>
          <button className="btn-primary w-full" disabled={!orderId || create.isPending} onClick={() => create.mutate()}>{create.isPending ? "Creating…" : "Create parcel"}</button>
        </div>
      </Modal>
    </>
  );
}
