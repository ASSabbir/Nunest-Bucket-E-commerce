import type { Order } from "@/types";

/** "Premium Cotton Socks × 2, Canvas Sneakers × 1, +1 more" */
export function itemsSummary(order: Order, max = 2): string {
  const shown = order.items.slice(0, max).map((i) => `${i.name} × ${i.quantity}`);
  const rest = order.items.length - max;
  return shown.join(", ") + (rest > 0 ? `, +${rest} more` : "");
}

export const variantText = (v: Record<string, string>) => Object.entries(v).map(([k, val]) => `${k}: ${val}`).join(", ");

/** "5 min ago", "3 h ago", "2 days ago" */
export function timeAgo(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}
