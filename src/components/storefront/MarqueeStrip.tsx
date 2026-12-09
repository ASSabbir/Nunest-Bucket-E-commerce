import { storeConfig } from "@/config/store";

/** Big scrolling statement strip under the hero. */
export function MarqueeStrip() {
  const items = [...storeConfig.marquee, ...storeConfig.marquee];
  return (
    <div className="marquee overflow-hidden border-y border-border bg-background py-5" aria-hidden>
      <div className="marquee-track">
        {items.map((text, i) => (
          <span key={i} className="flex shrink-0 items-center gap-10 pr-10 font-heading text-2xl font-bold tracking-tight sm:text-4xl">
            {text}<span className="text-accent">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
