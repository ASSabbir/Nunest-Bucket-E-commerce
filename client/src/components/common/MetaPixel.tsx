"use client";
import { useEffect } from "react";

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

/**
 * Meta Pixel for Facebook ads. Does nothing unless NEXT_PUBLIC_META_PIXEL_ID is set.
 * The script loads only after the first user interaction (or a long idle wait),
 * so it never competes with the page's first paint.
 */
export function MetaPixel() {
  useEffect(() => {
    if (!PIXEL_ID || (window as any).fbq) return;
    let loaded = false;
    const load = () => {
      if (loaded) return;
      loaded = true;
      const fbq: any = ((window as any).fbq = function (...args: unknown[]) { (fbq.queue = fbq.queue || []).push(args); });
      fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
      const s = document.createElement("script");
      s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(s);
      fbq("init", PIXEL_ID); fbq("track", "PageView");
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    const timer = setTimeout(load, 8000);
    return () => { events.forEach((e) => window.removeEventListener(e, load)); clearTimeout(timer); };
  }, []);
  return null;
}
