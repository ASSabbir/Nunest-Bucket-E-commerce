"use client";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/format";
import { useWishlist } from "@/store/wishlist";

export function WishlistButton({ productId, className }: { productId: string; className?: string }) {
  const hydrated = useHydrated();
  const active = useWishlist((s) => s.ids.includes(productId));
  const toggle = useWishlist((s) => s.toggle);
  const on = hydrated && active;
  return (
    <button
      type="button" aria-pressed={on} aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      onClick={(e) => { e.preventDefault(); toggle(productId); toast(on ? "Removed from wishlist" : "Saved to wishlist"); }}
      className={cn("grid h-10 w-10 place-items-center rounded-full bg-background/95 shadow-sm transition-transform duration-300 hover:scale-110", className)}
    >
      {/* key re-mounts the icon so the pop plays each time it turns on */}
      <Heart key={String(on)} size={17} className={on ? "heart-pop fill-danger text-danger" : ""} />
    </button>
  );
}
