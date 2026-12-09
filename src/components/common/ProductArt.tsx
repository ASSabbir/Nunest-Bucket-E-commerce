import { cn } from "@/lib/format";

/**
 * Clean placeholder surface used until you add real photos.
 * An image string like "art:sock:#171717:#EDE7DA" only uses the last colour as the tone.
 * Replace with real photo paths (e.g. "/images/products/socks-1.jpg") any time.
 */
export function parseArt(src: string) {
  const [, kind = "sock", color = "#171717", bg = "#EDE7DA"] = src.split(":");
  return { kind, color, bg };
}

export function ProductArt({ src, className, label }: { src: string; className?: string; label?: string }) {
  const { color, bg } = parseArt(src);
  return (
    <div
      className={cn("absolute inset-0 overflow-hidden", className)} role="img" aria-label={label}
      style={{ background: `radial-gradient(120% 90% at 25% 15%, rgb(255 255 255 / 0.65), transparent 60%), linear-gradient(160deg, ${bg}, ${bg})` }}
    >
      <span aria-hidden className="absolute inset-0 grid select-none place-items-center font-heading text-[clamp(4rem,22vw,9rem)] font-extrabold leading-none opacity-[0.06]" style={{ color }}>N</span>
    </div>
  );
}
