"use client";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn, formatDate } from "@/lib/format";
import { statusFlow, statusLabels } from "@/lib/status";
import { phoneRegex } from "@/lib/validation";
import { ordersService } from "@/services/modules/orders.service";

export function TrackOrderClient() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [phone, setPhone] = useState(params.get("phone") ?? "");
  const [lookup, setLookup] = useState<{ orderNumber: string; phone: string } | null>(
    params.get("order") && params.get("phone") ? { orderNumber: params.get("order")!, phone: params.get("phone")! } : null,
  );
  const [formError, setFormError] = useState("");

  // Looked up once per search. (The server limits how often one visitor may look up orders, so no polling.)
  const { data: order, error, isFetching } = useQuery({
    queryKey: ["orders", "track", lookup], enabled: Boolean(lookup), retry: false, refetchOnWindowFocus: false, staleTime: 60_000,
    queryFn: () => ordersService.track(lookup!.orderNumber, lookup!.phone),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim()) return setFormError("Enter your order number.");
    if (!phoneRegex.test(phone.trim())) return setFormError("Enter the phone number you used when ordering.");
    setFormError("");
    setLookup({ orderNumber, phone });
  };

  const reached = new Set(order?.statusHistory.map((h) => h.status));
  const ended = order && (order.status === "cancelled" || order.status === "returned");

  return (
    <div className="container-page py-12 pb-24">
      <div className="mx-auto max-w-xl">
        <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">Track your order</h1>
        <p className="mt-2 text-muted">Use the order number from your confirmation, like NB-20261207-0001, and the phone number you ordered with.</p>

        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          <div><label className="label" htmlFor="orderNumber">Order number</label><input id="orderNumber" className="input" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} /></div>
          <div><label className="label" htmlFor="trackPhone">Phone number</label><input id="trackPhone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          {formError && <p className="field-error" role="alert">{formError}</p>}
          <button className="btn-primary w-full" disabled={isFetching && !order}>Track order</button>
        </form>

        {error && <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{(error as Error).message}</p>}
      </div>

      {order && (
        <div className="card mx-auto mt-10 max-w-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-sm text-muted">Order {order.orderNumber}</p><h2 className="text-xl font-bold">{statusLabels[order.status]}</h2></div>
            <p className="text-sm text-muted">Placed {formatDate(order.createdAt)}</p>
          </div>

          <ol className="mt-6 space-y-0">
            {(ended ? order.statusHistory.map((h) => h.status) : statusFlow).map((s, i, arr) => {
              const done = reached.has(s);
              const entry = order.statusHistory.find((h) => h.status === s);
              return (
                <li key={s} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={cn("grid h-7 w-7 place-items-center rounded-full border text-xs", done ? "border-foreground bg-foreground text-primary-foreground" : "border-border text-muted")}>
                      {done ? <Check size={14} /> : i + 1}
                    </span>
                    {i < arr.length - 1 && <span className={cn("h-8 w-px", done ? "bg-foreground" : "bg-border")} />}
                  </div>
                  <div className="pb-6"><p className={cn("text-sm font-medium", !done && "text-muted")}>{statusLabels[s]}</p>{entry && <p className="text-xs text-muted">{formatDate(entry.at)}</p>}</div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}