import Image from "next/image";
import { ProductArt } from "./ProductArt";

/**
 * Renders a product/category/slider image. The parent must be `relative` with a fixed
 * aspect ratio, which also reserves space and prevents layout shift.
 */
export function ProductImage({ src, alt, sizes = "(min-width:1024px) 25vw, 50vw", priority = false, className }: {
  src: string; alt: string; sizes?: string; priority?: boolean; className?: string;
}) {
  if (!src) return <div className="absolute inset-0 bg-secondary" />;
  if (src.startsWith("art:")) return <ProductArt src={src} label={alt} className={className} />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className ?? "object-cover"} />;
}
