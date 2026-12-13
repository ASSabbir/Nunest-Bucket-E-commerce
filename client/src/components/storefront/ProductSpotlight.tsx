"use client";
import { ArrowRight, ArrowUpRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/common/ProductImage";
import { Reveal } from "@/components/common/Reveal";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Stars";
import { useProducts } from "@/hooks/useCatalog";
import { cn, discountPercent } from "@/lib/format";
import { stripHtml } from "@/lib/sanitize";
import { useCart } from "@/store/cart";
import type { Product } from "@/types";
import { WishlistButton } from "./WishlistButton";

/**
 * Which design to show. Change this number by hand:
 *   1 = Editorial split (one large feature product + two horizontal cards)
 *   2 = Lookbook (three large alternating rows)
 *   3 = Dark bento (image-filled cards on a charcoal section)
 */
const DESIGN: 1 | 2 | 3 = 1;

/* ---------- small shared helpers ---------- */

const tagOf = (p: Product) => (p.isBestSeller ? "Best seller" : p.isNewArrival ? "New" : "Featured");
const hasChoices = (p: Product) => p.variants.some((g) => g.options.length > 1);
const defaultVariants = (p: Product) => Object.fromEntries(p.variants.map((g) => [g.name, g.options[0]]));

type AddFn = (p: Product, qty: number, variants: Record<string, string>) => void;
interface DesignProps { picks: Product[]; add: AddFn }

/** "Add to bag", or "Choose options" when the product has sizes or colours to pick first. */
function Action({ p, add, className, dark }: { p: Product; add: AddFn; className?: string; dark?: boolean }) {
  const style = dark ? "btn btn-sm bg-white text-foreground hover:bg-accent" : "btn-primary btn-sm";
  if (hasChoices(p)) return <Link href={`/product/${p.slug}`} className={cn(style, className)}>Choose options</Link>;
  return (
    <button disabled={p.stock <= 0} onClick={() => add(p, 1, defaultVariants(p))} className={cn(style, className)}>
      <ShoppingBag size={14} />{p.stock <= 0 ? "Sold out" : "Add to bag"}
    </button>
  );
}

/* ---------- Design 1: Editorial split ---------- */

function Editorial({ picks, add }: DesignProps) {
  const [lead, ...rest] = picks;
  const leadOff = discountPercent(lead.price, lead.salePrice);

  return (
    <div className="section container-page">
      <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <h2 id="spotlight-title" className="display max-w-2xl text-[clamp(2.4rem,5.5vw,4.5rem)]">In the <span className="text-accent">spotlight</span></h2>
        <div className="max-w-sm">
          <p className="text-muted">Three pieces we would put in your hands first.</p>
          <Link href="/shop" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">See the full collection <ArrowRight size={15} /></Link>
        </div>
      </Reveal>

      <Reveal className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* Lead product */}
        <article className="group relative min-h-[560px] overflow-hidden rounded-[2rem] bg-background lg:min-h-[690px]">
          <Link href={`/product/${lead.slug}`} aria-label={`View ${lead.name}`} className="absolute inset-0 block">
            <span className="zoom-surface absolute inset-0"><ProductImage src={lead.images[0] ?? ""} alt={lead.name} sizes="(min-width:1024px) 55vw, 100vw" /></span>
          </Link>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/55 to-transparent" />
          <div className="pointer-events-none absolute left-5 top-5 flex gap-2">
            <span className="rounded-full bg-background/95 px-3.5 py-1.5 font-heading text-xs font-bold">01</span>
            {leadOff > 0 && <span className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground">-{leadOff}%</span>}
          </div>
          <WishlistButton productId={lead.id} className="absolute right-5 top-5 shadow-md" />

          <div className="absolute inset-x-4 bottom-4 rounded-3xl bg-background/95 p-5 shadow-xl backdrop-blur sm:inset-x-6 sm:bottom-6 sm:p-7">
            <p className="text-xs font-semibold text-accent">{tagOf(lead)}</p>
            <div className="mt-1 flex items-start justify-between gap-4">
              <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{lead.name}</h3>
              <Link href={`/product/${lead.slug}`} aria-label={`View ${lead.name}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={19} /></Link>
            </div>
            <p className="mt-2 line-clamp-2 max-w-md text-sm text-muted">{stripHtml(lead.description)}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4"><Price price={lead.price} salePrice={lead.salePrice} size="lg" /><span className="flex items-center gap-1.5 text-xs text-muted"><Stars rating={lead.rating} size={13} />({lead.reviews.length})</span></div>
              <Action p={lead} add={add} />
            </div>
          </div>
        </article>

        {/* Two supporting products */}
        <div className="grid gap-6">
          {rest.map((p, i) => (
            <article key={p.id} className="group grid overflow-hidden rounded-[2rem] bg-background sm:grid-cols-[44%_1fr]">
              <div className="relative min-h-[260px] overflow-hidden bg-secondary">
                <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="absolute inset-0 block">
                  <span className="zoom-surface absolute inset-0"><ProductImage src={p.images[0] ?? ""} alt={p.name} sizes="(min-width:1024px) 22vw, 100vw" /></span>
                </Link>
                <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-background/95 px-3 py-1 font-heading text-xs font-bold">0{i + 2}</span>
                <WishlistButton productId={p.id} className="absolute right-4 top-4 shadow-md" />
              </div>
              <div className="flex flex-col justify-between gap-6 p-6 sm:p-7">
                <div>
                  <p className="text-xs font-semibold text-accent">{tagOf(p)}</p>
                  <h3 className="mt-1.5 font-heading text-xl font-bold leading-tight tracking-tight sm:text-2xl">{p.name}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-muted">{stripHtml(p.description)}</p>
                </div>
                <div>
                  <div className="mb-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                    <Price price={p.price} salePrice={p.salePrice} size="lg" />
                    <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={18} /></Link>
                  </div>
                  <Action p={p} add={add} className="w-full" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </Reveal>
    </div>
  );
}

/* ---------- Design 2: Lookbook ---------- */

function Lookbook({ picks, add }: DesignProps) {
  return (
    <div className="section container-page">
      <Reveal className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
        <h2 id="spotlight-title" className="display text-[clamp(2.4rem,5.5vw,4.5rem)]">The <span className="text-accent">lookbook</span></h2>
        <p className="max-w-sm text-muted md:justify-self-end">Three pieces, one story each. Chosen for the way they feel on an ordinary day.</p>
      </Reveal>

      <div className="mt-14 divide-y divide-border border-t border-border">
        {picks.map((p, i) => {
          const off = discountPercent(p.price, p.salePrice);
          const flip = i % 2 === 1;
          return (
            <Reveal key={p.id}>
              <article className="group grid items-center gap-8 py-12 md:grid-cols-2 md:gap-16 lg:py-16">
                <div className={cn("relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-secondary", flip && "md:order-2")}>
                  <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="absolute inset-0 block">
                    <span className="zoom-surface absolute inset-0"><ProductImage src={p.images[0] ?? ""} alt={p.name} sizes="(min-width:768px) 45vw, 100vw" /></span>
                  </Link>
                  <WishlistButton productId={p.id} className="absolute right-5 top-5 shadow-md" />
                  {off > 0 && <span className="pointer-events-none absolute bottom-5 left-5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground">-{off}%</span>}
                </div>

                <div className={cn(flip && "md:order-1")}>
                  <div className="flex items-center gap-4">
                    <span aria-hidden className="outline-num font-heading text-7xl font-extrabold leading-none text-accent sm:text-8xl">0{i + 1}</span>
                    <span className="rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold">{tagOf(p)}</span>
                  </div>
                  <h3 className="display mt-5 text-[clamp(2rem,4vw,3.25rem)]">{p.name}</h3>
                  <p className="mt-4 line-clamp-3 max-w-md text-muted">{stripHtml(p.description)}</p>

                  {p.specifications.length > 0 && (
                    <dl className="mt-6 max-w-md divide-y divide-border border-y border-border text-sm">
                      {p.specifications.slice(0, 3).map((s) => (
                        <div key={s.label} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{s.label}</dt><dd className="font-medium">{s.value}</dd></div>
                      ))}
                    </dl>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                    <Price price={p.price} salePrice={p.salePrice} size="lg" />
                    <span className="flex items-center gap-2 text-xs text-muted"><Stars rating={p.rating} size={13} />{p.rating} ({p.reviews.length} reviews)</span>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Action p={p} add={add} className="px-8" />
                    <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="grid h-12 w-12 place-items-center rounded-full border border-border transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={19} /></Link>
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>

      <Reveal className="mt-4 text-center">
        <Link href="/shop" className="btn-outline px-9">See the full collection <ArrowRight size={16} /></Link>
      </Reveal>
    </div>
  );
}

/* ---------- Design 3: Dark bento ---------- */

function Bento({ picks, add }: DesignProps) {
  return (
    <div className="section container-page">
      <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <h2 id="spotlight-title" className="display max-w-2xl text-[clamp(2.4rem,5.5vw,4.5rem)]">Made to be <span className="text-accent">noticed</span></h2>
        <Link href="/shop" className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">Shop the collection <ArrowRight size={15} /></Link>
      </Reveal>

      <Reveal className="grid gap-5 lg:h-[720px] lg:grid-cols-[1.25fr_1fr] lg:grid-rows-2">
        {picks.map((p, i) => {
          const off = discountPercent(p.price, p.salePrice);
          return (
            <article key={p.id} className={cn("group relative isolate min-h-[380px] overflow-hidden rounded-[2rem] bg-white/5", i === 0 && "lg:row-span-2")}>
              <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="absolute inset-0 block">
                <span className="zoom-surface absolute inset-0"><ProductImage src={p.images[0] ?? ""} alt={p.name} sizes={i === 0 ? "(min-width:1024px) 55vw, 100vw" : "(min-width:1024px) 40vw, 100vw"} /></span>
              </Link>
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />

              <div className="pointer-events-none absolute left-5 top-5 flex items-center gap-2">
                <span className="rounded-full bg-white px-3.5 py-1.5 font-heading text-xs font-bold text-foreground">0{i + 1}</span>
                <span className="rounded-full bg-black/40 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">{tagOf(p)}</span>
                {off > 0 && <span className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-foreground">-{off}%</span>}
              </div>
              <WishlistButton productId={p.id} className="absolute right-5 top-5 shadow-md" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white sm:p-8">
                <div className="min-w-0">
                  <h3 className={cn("font-heading font-extrabold leading-tight tracking-tight", i === 0 ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl")}>{p.name}</h3>
                  <p className={cn("mt-2 max-w-md text-sm text-white/70", i === 0 ? "line-clamp-2" : "line-clamp-1")}>{stripHtml(p.description)}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <span className="text-white"><Price price={p.price} salePrice={p.salePrice} size={i === 0 ? "lg" : "md"} /></span>
                    <Action p={p} add={add} dark />
                  </div>
                </div>
                <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-foreground transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight size={19} /></Link>
              </div>
            </article>
          );
        })}
      </Reveal>
    </div>
  );
}

/* ---------- the component the page uses (name and props unchanged) ---------- */

/**
 * Three hand-picked products. Uses your Featured products first
 * (set the "Featured" switch in Admin > Products). Data comes from useProducts (unchanged).
 */
export function ProductSpotlight({ initial }: { initial: Product[] }) {
  const { data: products = [], synced } = useProducts(initial);
  const addToCart = useCart((s) => s.add);

  const picks = [...products.filter((p) => p.isFeatured), ...products.filter((p) => !p.isFeatured)].slice(0, 3);
  if (picks.length < 2) return null;

  return (
    <section
      aria-labelledby="spotlight-title"
      className={cn("transition-opacity duration-500", DESIGN === 1 && "bg-secondary", DESIGN === 3 && "bg-primary text-primary-foreground", synced ? "opacity-100" : "opacity-0")}
    >
      {DESIGN === 1 && <Editorial picks={picks} add={addToCart} />}
      {DESIGN === 2 && <Lookbook picks={picks} add={addToCart} />}
      {DESIGN === 3 && <Bento picks={picks} add={addToCart} />}
    </section>
  );
}