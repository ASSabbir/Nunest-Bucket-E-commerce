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

/** Demo account area. Sign-in is phone-only and nothing secret is stored (see README). */
export function AccountClient() {
  const hydrated = useHydrated();
  const { customerId, signIn, signOut } = useAuth();
  if (!hydrated) return <div className="container-page py-12"><Skeleton className="h-64" /></div>;
  return customerId ? <Dashboard customerId={customerId} onSignOut={signOut} /> : <SignIn onSignedIn={signIn} />;
}

function SignIn({ onSignedIn }: { onSignedIn: (id: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = phoneSchema.safeParse(form.phone);
    if (!phone.success) return setError(phone.error.issues[0].message);
    if (mode === "register" && form.name.trim().length < 2) return setError("Enter your name.");
    try {
      const customer = mode === "login" ? await customersService.login(form.phone) : await customersService.register(form);
      onSignedIn(customer.id);
      toast.success(`Welcome, ${customer.name.split(" ")[0]}`);
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <div className="container-page py-12 pb-24">
      <div className="mx-auto max-w-md">
        <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">{mode === "login" ? "Sign in" : "Create account"}</h1>
        <p className="mt-2 text-sm text-muted">Demo sign-in with your phone number. Try <b>01700000000</b>. No password is stored.</p>
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          {mode === "register" && <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" value={form.name} onChange={set("name")} /></div>}
          <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" type="tel" className="input" value={form.phone} onChange={set("phone")} /></div>
          {mode === "register" && <div><label className="label" htmlFor="email">Email (optional)</label><input id="email" type="email" className="input" value={form.email} onChange={set("email")} /></div>}
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="btn-primary w-full">{mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="mt-5 text-sm underline">
          {mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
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
