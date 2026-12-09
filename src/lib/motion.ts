// GSAP is loaded on demand so it never blocks first paint.
export const loadGsap = () => import("gsap").then((m) => m.gsap);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
