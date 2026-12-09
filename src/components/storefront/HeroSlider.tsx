"use client";
import { ArrowRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProductImage } from "@/components/common/ProductImage";
import { useSliders } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion";
import type { Slider } from "@/types";

const SLIDE_SECONDS = 7;

/** Heading split into words so each one can rise out of a mask (CSS keyframes, see globals.css). */
const Words = ({ text }: { text: string }) => (
  <>
    {text.split(" ").map((w, i) => (
      <span key={i} className="hero-word"><span style={{ "--i": i } as React.CSSProperties}>{w}</span>&nbsp;</span>
    ))}
  </>
);

export function HeroSlider({ initial }: { initial: Slider[] }) {
  const { data: slides = [] } = useSliders(initial);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const count = slides.length;
  const active = Math.min(index, Math.max(count - 1, 0));

  const go = useCallback((n: number) => setIndex((n + count) % Math.max(count, 1)), [count]);

  // Auto-advance is driven by the progress bar's animation ending, so pause/resume stay in sync.
  const onProgressEnd = () => { if (!prefersReducedMotion()) go(active + 1); };

  // GSAP micro-interactions (desktop only): the picture drifts with the pointer and the page scroll.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let cleanup = () => {};
    import("gsap").then(({ gsap }) => {
      const toX = gsap.quickTo(el.querySelectorAll(".hero-drift"), "x", { duration: 0.9, ease: "power3.out" });
      const toY = gsap.quickTo(el.querySelectorAll(".hero-drift"), "y", { duration: 0.9, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        toX(((e.clientX - r.left) / r.width - 0.5) * -26);
        toY(((e.clientY - r.top) / r.height - 0.5) * -20);
      };
      el.addEventListener("pointermove", move);
      cleanup = () => el.removeEventListener("pointermove", move);
    });
    return () => cleanup();
  }, []);

  if (!count) return <div className="skeleton h-[560px]" />;

  return (
    <section
      ref={root} aria-roledescription="carousel" aria-label="Featured offers" className="relative overflow-hidden bg-secondary"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      {/* soft glow behind the picture */}
      <div aria-hidden className="pointer-events-none absolute -right-32 top-0 h-[36rem] w-[36rem] rounded-full bg-accent/25 blur-[110px]" />

      <div className="container-page grid">
        {slides.map((s, i) => (
          <div
            key={s.id} aria-hidden={i !== active} inert={i !== active} role="group" aria-label={`Slide ${i + 1} of ${count}`}
            className={cn("grid items-center gap-10 py-12 transition-opacity duration-700 [grid-area:1/1] md:grid-cols-[1.15fr_0.85fr] md:gap-6 md:py-20 lg:min-h-[680px]",
              i === active ? "slide-active opacity-100" : "pointer-events-none opacity-0")}
          >
            <div className="order-2 md:order-1">
              <h1 className="display max-w-3xl text-[clamp(3rem,8.4vw,7rem)]"><Words text={s.heading} /></h1>
              <p className="hero-fade mt-7 max-w-md text-lg text-foreground/65" style={{ "--d": "0.6s" } as React.CSSProperties}>{s.subtitle}</p>
              <div className="hero-fade mt-9 flex flex-wrap items-center gap-x-8 gap-y-4" style={{ "--d": "0.75s" } as React.CSSProperties}>
                <Link href={s.ctaUrl} className="btn-primary group px-8">{s.ctaText}<ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
                <Link href="/shop" className="link-underline py-1 text-sm font-semibold">Browse everything</Link>
              </div>
              <ul className="hero-fade mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground/70" style={{ "--d": "0.9s" } as React.CSSProperties}>
                {["Cash on delivery", "Delivery from ৳70", "Easy returns"].map((t) => <li key={t} className="flex items-center gap-2"><Check size={15} className="text-accent" />{t}</li>)}
              </ul>
            </div>

            <div className="order-1 md:order-2">
              <div className="hero-drift relative mx-auto w-full max-w-[26rem] md:max-w-none">
                <div aria-hidden className="absolute inset-0 translate-x-4 translate-y-4 rounded-[2rem] border border-accent" />
                <div className="hero-frame relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-background shadow-[0_40px_80px_-30px_rgb(0_0_0/0.35)]">
                  <div className="hero-frame-inner absolute inset-0">
                    <div className="absolute inset-0 hidden md:block"><ProductImage src={s.desktopImage} alt={s.heading} sizes="(min-width:768px) 40vw, 0px" priority={i === 0} /></div>
                    <div className="absolute inset-0 md:hidden"><ProductImage src={s.mobileImage} alt={s.heading} sizes="100vw" priority={i === 0} /></div>
                  </div>
                </div>
                {/* rotating badge */}
                <div className="absolute -bottom-7 -left-5 grid h-28 w-28 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl sm:-left-9 sm:h-32 sm:w-32" aria-hidden>
                  <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 h-full w-full">
                    <defs><path id={`circle-${i}`} d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
                    <text fontSize="9.4" fontWeight="700" letterSpacing="2.1" fill="currentColor"><textPath href={`#circle-${i}`}>Cash on delivery · Premium everyday · </textPath></text>
                  </svg>
                  <span className="font-heading text-3xl font-extrabold text-accent">N</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="container-page absolute inset-x-0 bottom-6 flex items-center justify-between gap-6">
          <div className="flex flex-1 gap-2 sm:max-w-sm">
            {slides.map((s, i) => (
              <button key={s.id} onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === active} className="group relative h-6 flex-1">
                <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-foreground/15">
                  <span
                    key={`${i}-${active}`}
                    onAnimationEnd={i === active ? onProgressEnd : undefined}
                    className={cn("hero-progress absolute inset-0 block rounded-full bg-foreground", i < active && "scale-x-100", i > active && "scale-x-0")}
                    style={i === active ? { animation: `progress ${SLIDE_SECONDS}s linear forwards`, animationPlayState: paused ? "paused" : "running" } : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="hidden gap-2 sm:flex">
            <button onClick={() => go(active - 1)} aria-label="Previous slide" className="grid h-11 w-11 place-items-center rounded-full bg-background shadow-md transition-all duration-300 hover:scale-105 hover:bg-foreground hover:text-primary-foreground"><ChevronLeft size={18} /></button>
            <button onClick={() => go(active + 1)} aria-label="Next slide" className="grid h-11 w-11 place-items-center rounded-full bg-background shadow-md transition-all duration-300 hover:scale-105 hover:bg-foreground hover:text-primary-foreground"><ChevronRight size={18} /></button>
          </div>
        </div>
      )}
      <div className="h-8 md:hidden" />
    </section>
  );
}
