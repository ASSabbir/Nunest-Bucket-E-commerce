"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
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

/** Customer account. Sign in with email + password. The login itself is a secure cookie set by the server. */
export function AccountClient() {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const { customerId, signIn, signOut } = useAuth();
  const leave = async () => { await customersService.logout(); signOut(); qc.clear(); };
  if (!hydrated) return <div className="container-page py-12"><Skeleton className="h-64" /></div>;
  return customerId ? <Dashboard customerId={customerId} onSignOut={leave} /> : <SignIn onSignedIn={signIn} />;
}

function SignIn({ onSignedIn }: { onSignedIn: (id: string) => void }) {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = form.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (mode === "register") {
      if (form.name.trim().length < 2) return setError("Enter your full name.");
      const phone = phoneSchema.safeParse(form.phone);
      if (!phone.success) return setError(phone.error.issues[0].message);
      if (form.password.length < 8) return setError("Use at least 8 characters for your password.");
    } else if (!form.password) return setError("Enter your password.");
    setBusy(true); setError("");
    try {
      const customer = mode === "register"
        ? await customersService.register({ name: form.name.trim(), email, phone: form.phone.trim(), password: form.password })
        : await customersService.login(email, form.password);
      onSignedIn(customer.id);
      toast.success(`Welcome, ${customer.name.split(" ")[0]}`);
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  const switchMode = (m: "signin" | "register") => { setMode(m); setError(""); };

  return (
    <div className="container-page py-12 pb-24">
      <div className="mx-auto max-w-md">
        <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)]">{mode === "signin" ? "Sign in" : "Create account"}</h1>
        <p className="mt-2 text-sm text-muted">{mode === "signin" ? "Welcome back. Sign in to see your orders and saved addresses." : "Save your details for faster checkout and track every order."}</p>
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          {mode === "register" && (
            <div><label className="label" htmlFor="name">Full name</label><input id="name" autoComplete="name" className="input" value={form.name} onChange={set("name")} /></div>
          )}
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="input" value={form.email} onChange={set("email")} /></div>
          {mode === "register" && (
            <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" className="input" value={form.phone} onChange={set("phone")} /></div>
          )}
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} className="input pr-11" value={form.password} onChange={set("password")} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-foreground">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {mode === "register" && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          {mode === "signin"
            ? <>New here? <button type="button" className="underline" onClick={() => switchMode("register")}>Create an account</button></>
            : <>Already have an account? <button type="button" className="underline" onClick={() => switchMode("signin")}>Sign in</button></>}
        </p>
        <p className="mt-2 text-center text-xs text-muted">You can also order without an account.</p>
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
    onError: (e: Error) => toast.error(e.message),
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
        {tab === "orders" && (orders.length === 0 ? <EmptyState title="No orders yet" text="Orders you place while signed in show up here." href="/shop" cta="Start shopping" /> : (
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