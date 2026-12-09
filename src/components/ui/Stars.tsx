import { Star } from "lucide-react";

/** Read-only star rating (demo data). */
export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(rating) ? "fill-accent text-accent" : "text-border"} />
      ))}
    </span>
  );
}
