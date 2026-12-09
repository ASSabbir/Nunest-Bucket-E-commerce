"use client";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { storeConfig } from "@/config/store";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/format";
import { loadGsap, prefersReducedMotion } from "@/lib/motion";
import { selectCount, useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const cartCount = useCart(selectCount);
  const openDrawer = useCart((s) => s.openDrawer);
  const wishCount = useWishlist((s) => s.ids.length);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const badge = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  // Header slides away when scrolling down and returns on scroll up. A thin line shows reading progress.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > last && y > 160);
      last = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname]);

  // Micro-animation: the bag badge pops when an item is added.
  useEffect(() => {
    if (!hydrated || !cartCount || !badge.current || prefersReducedMotion()) return;
    loadGsap().then((gsap) => gsap.fromTo(badge.current, { scale: 1.8 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.2, 0.5)" }));
  }, [cartCount, hydrated]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const iconBtn = "relative grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 hover:bg-secondary";
  const count = (n: number, ref?: React.Ref<HTMLSpanElement>) =>
    hydrated && n > 0 ? <span ref={ref} className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-foreground">{n}</span> : null;

  return (
    <>
    <header className={cn("sticky top-0 z-40 border-b transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
      hidden && !menuOpen && !searchOpen ? "-translate-y-full" : "translate-y-0",
      scrolled ? "border-border bg-background/80 backdrop-blur-xl" : "border-transparent bg-background")}>
      <div className="container-page flex h-[72px] items-center gap-4">
        <button className={`${iconBtn} lg:hidden`} onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={21} /></button>

        <Link href="/" className="font-heading text-[1.35rem] font-extrabold tracking-tight">
          Nunest<span className="text-accent">.</span><span className="font-medium text-muted"> Bucket</span>
        </Link>

        <nav className="ml-12 hidden gap-9 lg:flex" aria-label="Main">
          {storeConfig.nav.map((l) => (
            <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined}
              className="link-underline py-1 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground aria-[current=page]:text-foreground">{l.label}</Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center">
          <button className={iconBtn} onClick={() => setSearchOpen((v) => !v)} aria-label="Search" aria-expanded={searchOpen}><Search size={20} /></button>
          <Link href="/account" className={`${iconBtn} hidden sm:grid`} aria-label="Account"><User size={20} /></Link>
          <Link href="/account?tab=wishlist" className={iconBtn} aria-label="Wishlist"><Heart size={20} />{count(wishCount)}</Link>
          <button onClick={openDrawer} className={iconBtn} aria-label="Open bag"><ShoppingBag size={20} />{count(cartCount, badge)}</button>
        </div>
      </div>

      {/* Search panel slides open */}
      <div className={cn("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", searchOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <form onSubmit={submitSearch} className="overflow-hidden" aria-hidden={!searchOpen}>
          <div className="container-page flex gap-3 pb-5 pt-1">
            <input tabIndex={searchOpen ? 0 : -1} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search socks, watches, shoes" className="input" aria-label="Search products" />
            <button tabIndex={searchOpen ? 0 : -1} className="btn-primary">Search</button>
          </div>
        </form>
      </div>

      <div ref={progress} className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left scale-x-0 bg-accent" aria-hidden />

    </header>

      {/* Mobile menu drawer */}
      <div className={cn("fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden", menuOpen ? "opacity-100" : "pointer-events-none opacity-0")} onClick={() => setMenuOpen(false)}>
        <nav inert={!menuOpen} onClick={(e) => e.stopPropagation()} aria-label="Mobile"
          className={cn("h-full w-[82%] max-w-sm bg-background p-7 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", menuOpen ? "translate-x-0" : "-translate-x-full")}>
          <button className={`${iconBtn} mb-8 -ml-2`} onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={22} /></button>
          <ul>
            {[...storeConfig.nav, { label: "My account", href: "/account" }].map((l, i) => (
              <li key={l.href} className="border-b border-border">
                <Link href={l.href} className="flex items-center justify-between py-5 font-heading text-2xl font-bold" style={{ transitionDelay: `${i * 40}ms` }}>{l.label}<span className="text-accent">→</span></Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
