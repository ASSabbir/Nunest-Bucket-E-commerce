"use client";
import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/lib/motion";

/**
 * Smooth scroll-in. Content already on screen is left alone (no flash); content below the
 * fold fades and lifts in as it arrives. `stagger` animates the direct children one by one.
 */
export function Reveal({ children, className, stagger = false, y = 32 }: {
  children: React.ReactNode; className?: string; stagger?: boolean; y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    const targets = stagger ? Array.from(el.children) : [el];
    let observer: IntersectionObserver | undefined;
    let cancelled = false;

    loadGsap().then((gsap) => {
      if (cancelled) return;
      gsap.set(targets, { opacity: 0, y });
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.to(targets, { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.09, clearProps: "transform" });
        observer?.disconnect();
      }, { rootMargin: "0px 0px -8% 0px" });
      observer.observe(el);
    });
    return () => { cancelled = true; observer?.disconnect(); };
  }, [stagger, y]);

  return <div ref={ref} className={className}>{children}</div>;
}
