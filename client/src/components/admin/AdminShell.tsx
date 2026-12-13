"use client";
import {
  BarChart3, Boxes, ChevronsLeft, ImageIcon, LayoutDashboard, LogOut, Menu, Package, ShoppingCart,
  Tag, Truck, Users, Gift, Layers, Megaphone,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DataWarmup } from "@/components/common/DataWarmup";
import { cn } from "@/lib/format";
import { adminAuthService } from "@/services/modules/admin-auth.service";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/sliders", label: "Hero sliders", icon: ImageIcon },
  { href: "/admin/announcements", label: "Top bar", icon: Megaphone },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/campaigns", label: "Free delivery", icon: Gift },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/couriers", label: "Couriers", icon: Truck },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false); // mobile drawer

  const qc = useQueryClient();
  // Who is signed in? A 401 here means the session ended, so go to the login page.
  const me = useQuery({ queryKey: ["admin", "me"], queryFn: adminAuthService.me, retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: true });
  useEffect(() => { if (me.isError) router.replace("/admin/login"); }, [me.isError, router]);

  const logout = async () => {
    await adminAuthService.logout().catch(() => undefined);
    qc.clear();
    router.replace("/admin/login");
  };

  const sidebar = (
    <nav className="flex h-full flex-col bg-primary text-primary-foreground" aria-label="Admin">
      <div className="flex h-16 items-center justify-between px-4">
        {!collapsed && <span className="font-heading text-lg font-extrabold">Nunest<span className="text-accent">Admin</span></span>}
        <button onClick={() => setCollapsed((c) => !c)} aria-label="Collapse sidebar" className="hidden h-8 w-8 place-items-center rounded-lg hover:bg-white/10 lg:grid"><ChevronsLeft size={18} className={collapsed ? "rotate-180" : ""} /></button>
      </div>
      <ul className="flex-1 space-y-1 px-2">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)} title={label}
                className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm", active ? "bg-white/15 font-semibold" : "text-white/70 hover:bg-white/10")}>
                <Icon size={18} />{!collapsed && label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="space-y-1 p-2">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/10"><Boxes size={18} />{!collapsed && "View store"}</Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/10"><LogOut size={18} />{!collapsed && "Sign out"}</button>
      </div>
    </nav>
  );

  // Never flash admin screens to someone who is not signed in.
  if (!me.data) return <div className="grid min-h-screen place-items-center bg-secondary/50 text-sm text-muted">{me.isError ? "Redirecting to sign in…" : "Loading…"}</div>;

  return (
    <div className="flex min-h-screen bg-secondary/50">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 transition-all lg:block", collapsed ? "w-[72px]" : "w-60")}>{sidebar}</aside>
      {open && <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)}><div className="h-full w-64" onClick={(e) => e.stopPropagation()}>{sidebar}</div></div>}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background px-4 sm:px-6">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-secondary lg:hidden"><Menu size={20} /></button>
          <p className="ml-auto hidden text-sm text-muted sm:block">{me.data?.name} <span className="capitalize">({me.data?.role})</span></p>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground" title={me.data?.email}>{(me.data?.name ?? "AD").slice(0, 2).toUpperCase()}</span>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        <DataWarmup scope="admin" routes={nav.map((n) => n.href)} />
      </div>
    </div>
  );
}

export function PageHeader({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>{text && <p className="mt-1 text-sm text-muted">{text}</p>}</div>
      {action}
    </div>
  );
}