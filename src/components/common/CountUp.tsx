"use client";
import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/lib/motion";

/** Number that counts up when it scrolls into view. Shows the final value without JavaScript. */
export function CountUp({ to, prefix = "", suffix = "", className }: { to: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const format = (n: number) => `${prefix}${Math.round(n).toLocaleString("en-US")}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let observer: IntersectionObserver | undefined;
    let cancelled = false;
    loadGsap().then((gsap) => {
      if (cancelled) return;
      const state = { v: 0 };
      el.textContent = format(0);
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.to(state, { v: to, duration: 1.8, ease: "power2.out", onUpdate: () => { el.textContent = format(state.v); } });
        observer?.disconnect();
      });
      observer.observe(el);
    });
    return () => { cancelled = true; observer?.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);

  return <span ref={ref} className={className}>{format(to)}</span>;
}
