"use client";
import { Play } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { ProductImage } from "@/components/common/ProductImage";
import { useProducts } from "@/hooks/useCatalog";
import type { Product } from "@/types";

/**
 * Product video tiles. A real <video> only loads when the product has a video file
 * (add paths like "/videos/socks.mp4" to the product); otherwise a poster with a play icon shows.
 */
export function VideoShowcase({ initial }: { initial: Product[] }) {
  const { data: products = [] } = useProducts(initial);
  const picks = products.filter((p) => p.isFeatured).slice(0, 2);
  if (!picks.length) return null;

  return (
    <section className="container-page section">
      <Reveal><h2 className="display text-[clamp(2.2rem,5vw,4rem)]">See it up close</h2></Reveal>
      <Reveal stagger className="mt-10 grid gap-4 md:grid-cols-2">
        {picks.map((p) => (
          <Link key={p.id} href={`/product/${p.slug}`} className="group relative block aspect-[16/10] overflow-hidden rounded-3xl bg-secondary">
            {p.videos[0] ? (
              <video src={p.videos[0]} muted loop playsInline preload="none" poster={p.images[0]} className="h-full w-full object-cover"
                onMouseEnter={(e) => e.currentTarget.play()} onMouseLeave={(e) => e.currentTarget.pause()} />
            ) : (
              <span className="zoom-surface absolute inset-0"><ProductImage src={p.images[1] ?? p.images[0]} alt={p.name} sizes="(min-width:768px) 50vw, 100vw" /></span>
            )}
            <span className="absolute bottom-4 left-4 flex items-center gap-3 rounded-full bg-background py-2 pl-2 pr-5 text-sm font-semibold shadow-sm">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground"><Play size={13} className="fill-current" /></span>
              {p.name}
            </span>
          </Link>
        ))}
      </Reveal>
    </section>
  );
}
