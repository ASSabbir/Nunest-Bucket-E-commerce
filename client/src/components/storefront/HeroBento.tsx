"use client";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { parseArt } from "@/components/common/ProductArt";
import { ProductImage } from "@/components/common/ProductImage";
import { useSliders } from "@/hooks/useCatalog";
import { cn } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion";
import type { Slider } from "@/types";

/* ---------- helpers ---------- */

const isDarkHex = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.55;
};

/** Photo slides get a dark gradient + white text. Colour-block slides pick readable text from their tone. */
function look(src: string) {
  if (!src.startsWith("art:")) return { photo: true, bg: "#171717", dark: true };
  const bg = parseArt(src).bg;
  return { photo: false, bg, dark: isDarkHex(bg) };
}

/** Each word rises out of a mask (CSS keyframes in globals.css). */
const Words = ({ text }: { text: string }) => (
  <>
    {text.split(" ").map((w, i) => (
      <span key={i} className="hero-word"><span style={{ "--i": i } as React.CSSProperties}>{w}</span>&nbsp;</span>
    ))}
  </>
);

/** Decorative rings shown on colour-block slides (they disappear once a real photo is used). */
const Rings = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 400 400" className={cn("pointer-events-none absolute opacity-[0.14]", className)} fill="none" stroke="currentColor" strokeWidth="1.2">
    {[190, 150, 110, 70].map((r) => <circle key={r} cx="200" cy="200" r={r} />)}
  </svg>
);

/**
 * Slides advance when the progress bar's animation ends, so the bar and the slider can never drift apart.
 * Nothing pauses on hover. Visitors can use the pause button instead (an accessibility need).
 */
function useSlides(count: number, playing: boolean) {
  const [index, setIndex] = useState(0);
  const active = Math.min(index, Math.max(count - 1, 0));
  const go = (n: number) => setIndex(((n % count) + count) % count);
  const onEnd = () => { if (!prefersReducedMotion()) go(active + 1); };
  return { active, go, onEnd, playing };
}

/* ---------- main banner (big) ---------- */
// Text sizes use "cqw" (a percentage of the banner's OWN width), so headings can never outgrow their banner.

function MainSlider({ slides, playing, seconds = 7 }: { slides: Slider[]; playing: boolean; seconds?: number }) {
  const { active, go, onEnd } = useSlides(slides.length, playing);
  const count = slides.length;

  return (
    <div className="grain relative isolate h-full overflow-hidden rounded-[2rem] [container-type:inline-size]" role="group" aria-roledescription="carousel" aria-label="Main banner">
      {slides.map((s, i) => {
        const { photo, bg, dark } = look(s.desktopImage);
        const isActive = i === active;
        return (
          <div key={s.id} aria-hidden={!isActive} inert={!isActive} style={{ background: bg }}
            className={cn("absolute inset-0 transition-opacity duration-[1200ms]", isActive ? "slide-active z-10 opacity-100" : "pointer-events-none opacity-0")}>
            <div className="kenburns absolute inset-0">
              <div className="absolute inset-0 hidden md:block"><ProductImage src={s.desktopImage} alt="" sizes="(min-width:1024px) 62vw, 100vw" priority={i === 0} /></div>
              <div className="absolute inset-0 md:hidden"><ProductImage src={s.mobileImage} alt="" sizes="100vw" priority={i === 0} /></div>
            </div>
            {photo ? <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20" /> : <Rings className="-right-24 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 text-current" />}
            <span aria-hidden className={cn("outline-num pointer-events-none absolute -right-4 bottom-0 select-none font-heading text-[clamp(7rem,38cqw,22rem)] font-extrabold leading-[0.75]", dark ? "text-white/25" : "text-foreground/15")}>{String(i + 1).padStart(2, "0")}</span>

            <div className={cn("relative z-10 flex h-full flex-col justify-end p-6 sm:p-10 lg:p-14", dark ? "text-white" : "text-foreground")}>
              <h2 className="display max-w-[16ch] text-[clamp(2rem,9.5cqw,5.5rem)]"><Words text={s.heading} /></h2>
              <p className="hero-fade mt-5 max-w-md text-base opacity-80 sm:text-lg" style={{ "--d": "0.55s" } as React.CSSProperties}>{s.subtitle}</p>
              <div className="hero-fade mt-8" style={{ "--d": "0.7s" } as React.CSSProperties}>
                <Link href={s.ctaUrl} tabIndex={isActive ? 0 : -1} className={cn("btn group px-8", dark ? "bg-white text-foreground hover:-translate-y-0.5 hover:shadow-xl" : "bg-primary text-primary-foreground hover:-translate-y-0.5 hover:shadow-xl")}>
                  {s.ctaText}<ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      {/* progress segments (top) and arrows (bottom right) */}
      {count > 1 && (
        <>
          <div className="absolute inset-x-6 top-6 z-30 flex gap-2 sm:inset-x-10 lg:inset-x-14 lg:top-9" role="tablist" aria-label="Slides">
            {slides.map((s, i) => {
              const light = !look(slides[active].desktopImage).dark;
              return (
                <button key={s.id} role="tab" aria-selected={i === active} onClick={() => go(i)} aria-label={`Slide ${i + 1}`} className="group relative h-5 flex-1">
                  <span className={cn("absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full", light ? "bg-foreground/20" : "bg-white/30")}>
                    <span key={`${i}-${active}`} onAnimationEnd={i === active ? onEnd : undefined}
                      className={cn("hero-progress absolute inset-0 block rounded-full", light ? "bg-foreground" : "bg-white", i < active && "scale-x-100", i > active && "scale-x-0")}
                      style={i === active ? { animation: `progress ${seconds}s linear forwards`, animationPlayState: playing ? "running" : "paused" } : undefined} />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="absolute bottom-6 right-6 z-30 hidden gap-2 sm:flex lg:bottom-10 lg:right-12">
            <button onClick={() => go(active - 1)} aria-label="Previous slide" className="grid h-12 w-12 place-items-center rounded-full bg-background/90 shadow-md backdrop-blur transition-all duration-300 hover:scale-105 hover:bg-foreground hover:text-primary-foreground"><ChevronLeft size={19} /></button>
            <button onClick={() => go(active + 1)} aria-label="Next slide" className="grid h-12 w-12 place-items-center rounded-full bg-background/90 shadow-md backdrop-blur transition-all duration-300 hover:scale-105 hover:bg-foreground hover:text-primary-foreground"><ChevronRight size={19} /></button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- small side banner ---------- */

function SideSlider({ slides, playing, seconds, label }: { slides: Slider[]; playing: boolean; seconds: number; label: string }) {
  const { active, go, onEnd } = useSlides(slides.length, playing);

  return (
    <div className="grain relative isolate h-full overflow-hidden rounded-[2rem] [container-type:inline-size]" role="group" aria-roledescription="carousel" aria-label={label}>
      {slides.map((s, i) => {
        const { photo, bg, dark } = look(s.desktopImage);
        const isActive = i === active;
        return (
          <div key={s.id} aria-hidden={!isActive} inert={!isActive} style={{ background: bg }}
            className={cn("absolute inset-0 transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]", isActive ? "slide-active z-10 translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0")}>
            <div className="kenburns absolute inset-0">
              <div className="absolute inset-0 hidden md:block"><ProductImage src={s.desktopImage} alt="" sizes="(min-width:1024px) 30vw, 50vw" /></div>
              <div className="absolute inset-0 md:hidden"><ProductImage src={s.mobileImage} alt="" sizes="100vw" /></div>
            </div>
            {photo ? <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" /> : <Rings className="-bottom-16 -right-16 h-72 w-72 text-current" />}

            <Link href={s.ctaUrl} tabIndex={isActive ? 0 : -1} className={cn("group relative z-10 flex h-full flex-col justify-between p-6 sm:p-7", dark ? "text-white" : "text-foreground")}>
              <span className="hero-fade text-xs font-medium opacity-70" style={{ "--d": "0.15s" } as React.CSSProperties}>{s.subtitle}</span>
              <span className="flex items-end justify-between gap-4">
                <span className="display text-[clamp(1.4rem,9cqw,2.4rem)]"><Words text={s.heading} /></span>
                <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-full transition-all duration-500 group-hover:rotate-45 group-hover:scale-110", dark ? "bg-white text-foreground" : "bg-primary text-primary-foreground")}><ArrowUpRight size={19} /></span>
              </span>
            </Link>
          </div>
        );
      })}

      {slides.length > 1 && (
        <div className="absolute right-5 top-5 z-30 flex gap-1.5" role="tablist" aria-label={`${label} slides`}>
          {slides.map((s, i) => {
            const dark = look(slides[active].desktopImage).dark;
            return (
              <button key={s.id} role="tab" aria-selected={i === active} onClick={() => go(i)} aria-label={`Slide ${i + 1}`} className="relative h-5 w-9">
                <span className={cn("absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full", dark ? "bg-white/30" : "bg-foreground/20")}>
                  <span key={`${i}-${active}`} onAnimationEnd={i === active ? onEnd : undefined}
                    className={cn("hero-progress absolute inset-0 block rounded-full", dark ? "bg-white" : "bg-foreground", i < active && "scale-x-100", i > active && "scale-x-0")}
                    style={i === active ? { animation: `progress ${seconds}s linear forwards`, animationPlayState: playing ? "running" : "paused" } : undefined} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- tall poster (image only, left) ---------- */

/** Image-only poster, like a social media story or post. Put the text (50% OFF...) in the picture itself. */
function PosterSlider({ slides, playing, seconds = 6 }: { slides: Slider[]; playing: boolean; seconds?: number }) {
  const { active, go, onEnd } = useSlides(slides.length, playing);

  return (
    <div className="relative isolate h-full w-full overflow-hidden rounded-[2rem] bg-secondary" role="group" aria-roledescription="carousel" aria-label="Poster">
      {slides.map((s, i) => {
        const isActive = i === active;
        const link = s.ctaUrl && s.ctaUrl !== "#" ? s.ctaUrl : null;
        const picture = (
          <>
            <div className="absolute inset-0 hidden sm:block"><ProductImage src={s.desktopImage || s.mobileImage} alt={s.title} sizes="(min-width:1024px) 24vw, 60vw" priority={i === 0} /></div>
            <div className="absolute inset-0 sm:hidden"><ProductImage src={s.mobileImage || s.desktopImage} alt={s.title} sizes="60vw" priority={i === 0} /></div>
          </>
        );
        return (
          <div key={s.id} aria-hidden={!isActive} inert={!isActive}
            className={cn("group absolute inset-0 transition-opacity duration-[1100ms]", isActive ? "slide-active z-10 opacity-100" : "pointer-events-none opacity-0")}>
            <div className="kenburns zoom-surface absolute inset-0">
              {link ? <Link href={link} tabIndex={isActive ? 0 : -1} aria-label={s.title} className="absolute inset-0 block">{picture}</Link> : <div className="absolute inset-0">{picture}</div>}
            </div>
          </div>
        );
      })}

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 z-30 flex justify-center gap-1.5" role="tablist" aria-label="Poster slides">
          {slides.map((s, i) => (
            <button key={s.id} role="tab" aria-selected={i === active} onClick={() => go(i)} aria-label={`Poster ${i + 1}`} className="relative h-5 w-9">
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/50 backdrop-blur">
                <span key={`${i}-${active}`} onAnimationEnd={i === active ? onEnd : undefined}
                  className={cn("hero-progress absolute inset-0 block rounded-full bg-white", i < active && "scale-x-100", i > active && "scale-x-0")}
                  style={i === active ? { animation: `progress ${seconds}s linear forwards`, animationPlayState: playing ? "running" : "paused" } : undefined} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- the whole banner area ---------- */

/**
 * Bento-style homepage banner: a tall image-only poster (left), one big main slider, and up to two small
 * side sliders. Which area a slide belongs to is set in Admin > Hero sliders ("Banner area").
 */
export function HeroBento({ initial }: { initial: Slider[] }) {
  const { data: slides = [], synced } = useSliders(initial);
  const [playing, setPlaying] = useState(true);
  useEffect(() => { if (prefersReducedMotion()) setPlaying(false); }, []);

  const where = (p: string) => slides.filter((s) => (s.placement ?? "main") === p);
  const poster = where("poster"), main = where("main"), top = where("side-top"), bottom = where("side-bottom");
  const sides = [top, bottom].filter((s) => s.length > 0);

  if (!poster.length && !main.length && !sides.length) return <div className="container-page py-5"><div className="skeleton h-[520px] rounded-[2rem]" /></div>;

  // Desktop height. The poster is 9:16 (a social media story), so its column width follows from the height.
  // The poster column only appears on wide screens (xl); on laptops the banners keep their roomy two-column layout.
  const base = [main.length && "minmax(0,1.9fr)", sides.length && "minmax(0,1fr)"].filter(Boolean).join(" ");
  const withPoster = ["calc(var(--h)*0.5625)", base].filter(Boolean).join(" ");

  return (
    <section aria-label="Featured offers" className={cn("mx-auto w-full px-5 pb-2 pt-4 transition-opacity duration-500 sm:px-8 sm:pt-5 lg:px-12", poster.length ? "max-w-[96rem]" : "max-w-[84rem]", synced ? "opacity-100" : "opacity-0")}>
      {/* The height is always fixed on desktop. Slides are absolutely positioned, so without it the banner would collapse to nothing. */}
      <div className="relative grid gap-4 lg:h-[var(--h)] lg:grid-cols-[var(--cols)] xl:grid-cols-[var(--cols-xl)]"
        style={{ "--h": "clamp(540px, 42vw, 700px)", "--cols": base, "--cols-xl": poster.length ? withPoster : base } as React.CSSProperties}>
        {poster.length > 0 && (
          <div className="order-2 mx-auto aspect-[9/16] h-[480px] max-w-full lg:max-xl:hidden xl:order-1 xl:aspect-auto xl:h-full xl:w-full"><PosterSlider slides={poster} playing={playing} /></div>
        )}
        {main.length > 0 && <div className="order-1 h-[540px] sm:h-[600px] lg:h-full xl:order-2"><MainSlider slides={main} playing={playing} /></div>}
        {sides.length > 0 && (
          <div className="order-3 grid min-h-0 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[repeat(var(--n),minmax(0,1fr))]" style={{ "--n": sides.length } as React.CSSProperties}>
            {top.length > 0 && <div className="h-60 sm:h-72 lg:h-full lg:min-h-0"><SideSlider slides={top} playing={playing} seconds={5.5} label="Side banner, top" /></div>}
            {bottom.length > 0 && <div className="h-60 sm:h-72 lg:h-full lg:min-h-0"><SideSlider slides={bottom} playing={playing} seconds={6.5} label="Side banner, bottom" /></div>}
          </div>
        )}
      </div>

      {/* Pause/play: the only way to stop the banners (nothing pauses on hover). */}
      <div className="mt-3 flex justify-end">
        <button onClick={() => setPlaying((v) => !v)} aria-pressed={!playing} className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-secondary hover:text-foreground">
          {playing ? <><Pause size={13} /> Pause banners</> : <><Play size={13} /> Play banners</>}
        </button>
      </div>
    </section>
  );
}