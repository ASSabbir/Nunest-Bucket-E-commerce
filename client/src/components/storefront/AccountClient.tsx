"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { useProducts } from "@/hooks/useCatalog";
import { useHydrated } from "@/hooks/useHydrated";
import { cn, formatDate, formatTaka } from "@/lib/format";
import { statusLabels, statusTone } from "@/lib/status";
import { phoneSchema } from "@/lib/validation";
import { customersService } from "@/services/modules/customers.service";
import { ordersService } from "@/services/modules/orders.service";
import { useAuth } from "@/store/auth";
import { useWishlist } from "@/store/wishlist";
import { ProductGrid } from "./ProductGrid";

/** Customer account. Sign-in is a one-time code sent by SMS. The login itself is a secure cookie set by the server. */
export function AccountClient() {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const { customerId, signIn, signOut } = useAuth();
  const leave = async () => { await customersService.logout(); signOut(); qc.clear(); };
  if (!hydrated) return <div className="container-page py-12"><Skeleton className="h-64" /></div>;
  return customerId ? <Dashboard customerId={customerId} onSignOut={leave} /> : <SignIn onSignedIn={signIn} />;
}

function SignIn({ onSignedIn }: { onSignedIn: (id: string) => void }) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [form, setForm] = useState({ name: "", phone: "", code: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const phone = phoneSchema.safeParse(form.phone);
    if (!phone.success) return setError(phone.error.issues[0].message);
    setBusy(true); setError("");
    try { await customersService.requestOtp(form.phone.trim()); setStep("code"); toast.success("Code sent by SMS"); }
    catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(form.code.trim())) return setError("Enter the 6-digit code from the SMS.");
    setBusy(true); setError("");
    try {
      const customer = await customersService.verifyOtp(form.phone.trim(), form.code.trim(), form.name.trim() || undefined);
      onSignedIn(customer.id);
      toast.success(`Welcome, ${customer.name.split(" ")[0]}`);
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  return (
    <div className="container-page py-12 pb-24">
      <div className="mx-auto max-w-md">
        <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">Sign in</h1>
        <p className="mt-2 text-sm text-muted">{step === "phone" ? "We will text you a 6-digit code. New here? Your account is created automatically." : `Enter the code we sent to ${form.phone}.`}</p>
        {step === "phone" ? (
          <form onSubmit={sendCode} className="mt-8 space-y-4" noValidate>
            <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" className="input" value={form.phone} onChange={set("phone")} /></div>
            <div><label className="label" htmlFor="name">Your name (only needed the first time)</label><input id="name" autoComplete="name" className="input" value={form.name} onChange={set("name")} /></div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-4" noValidate>
            <div><label className="label" htmlFor="code">6-digit code</label><input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input tracking-widest" value={form.code} onChange={set("code")} autoFocus /></div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
            <div className="flex justify-between text-sm">
              <button type="button" className="underline" onClick={() => { setStep("phone"); setError(""); }}>Change number</button>
              <button type="button" className="underline" disabled={busy} onClick={() => sendCode()}>Send a new code</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const tabs = ["orders", "wishlist", "addresses", "profile"] as const;

function Dashboard({ customerId, onSignOut }: { customerId: string; onSignOut: () => void }) {
  const qc = useQueryClient();
  const initialTab = useSearchParams().get("tab");
  const [tab, setTab] = useState<(typeof tabs)[number]>(tabs.includes(initialTab as never) ? (initialTab as never) : "orders");
  const wishIds = useWishlist((s) => s.ids);
  const { data: products = [] } = useProducts();

  const { data: customer, isLoading } = useQuery({ queryKey: ["customers", customerId], queryFn: () => customersService.getById(customerId) });
  const { data: orders = [] } = useQuery({
    queryKey: ["orders", "phone", customer?.phone], enabled: Boolean(customer), queryFn: () => ordersService.listByPhone(customer!.phone),
  });
  const [profile, setProfile] = useState<{ name: string; email: string } | null>(null);
  const save = useMutation({
    mutationFn: customersService.save,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers"] }); toast.success("Profile saved"); },
  });

  if (isLoading) return <div className="container-page py-12"><Skeleton className="h-64" /></div>;
  if (!customer) { onSignOut(); return null; }
  const form = profile ?? { name: customer.name, email: customer.email ?? "" };

  return (
    <div className="container-page py-12 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">Hello, {customer.name.split(" ")[0]}</h1><p className="text-sm text-muted">{customer.phone}</p></div>
        <button onClick={onSignOut} className="btn-outline btn-sm">Sign out</button>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-border" role="tablist">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold capitalize", tab === t ? "border-foreground" : "border-transparent text-muted")}>{t}</button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "orders" && (orders.length === 0 ? <EmptyState title="No orders yet" text="Orders placed with this phone number show up here." href="/shop" cta="Start shopping" /> : (
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div><p className="font-semibold">{o.orderNumber}</p><p className="text-sm text-muted">{formatDate(o.createdAt)} · {o.items.length} item(s) · {formatTaka(o.total)}</p></div>
                <div className="flex items-center gap-3"><span className={cn("chip", statusTone(o.status))}>{statusLabels[o.status]}</span>
                  <Link href={`/track-order?order=${o.orderNumber}&phone=${o.customer.phone}`} className="text-sm underline">Track</Link></div>
              </li>
            ))}
          </ul>
        ))}

        {tab === "wishlist" && (wishIds.length === 0 ? <EmptyState title="Your wishlist is empty" text="Tap the heart on any product to save it." href="/shop" cta="Browse products" />
          : <ProductGrid products={products.filter((p) => wishIds.includes(p.id))} />)}

        {tab === "addresses" && (customer.addresses.length === 0 ? <EmptyState title="No saved addresses" text="Tick “Save this address” at checkout to keep one here." /> : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {customer.addresses.map((a, i) => (
              <li key={i} className="card p-4 text-sm">
                <p className="font-semibold">{a.area}</p><p className="text-muted">{a.fullAddress}, {a.upazilaName}, {a.districtName}</p>
                <button className="mt-3 text-danger underline" onClick={() => save.mutate({ ...customer, addresses: customer.addresses.filter((_, j) => j !== i) })}>Remove</button>
              </li>
            ))}
          </ul>
        ))}

        {tab === "profile" && (
          <form className="max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate({ ...customer, name: form.name, email: form.email || undefined }); }}>
            <div><label className="label" htmlFor="pname">Full name</label><input id="pname" className="input" value={form.name} onChange={(e) => setProfile({ ...form, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="pemail">Email</label><input id="pemail" type="email" className="input" value={form.email} onChange={(e) => setProfile({ ...form, email: e.target.value })} /></div>
            <button className="btn-primary">Save profile</button>
          </form>
        )}
      </div>
    </div>
  );
}