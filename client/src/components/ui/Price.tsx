import { cn, discountPercent, formatTaka } from "@/lib/format";

export function Price({ price, salePrice, size = "md" }: { price: number; salePrice?: number; size?: "md" | "lg" }) {
  const onSale = salePrice && salePrice < price;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-semibold", size === "lg" ? "text-2xl" : "text-sm")}>{formatTaka(onSale ? salePrice : price)}</span>
      {onSale && (
        <>
          <span className={cn("text-muted line-through", size === "lg" ? "text-base" : "text-xs")}>{formatTaka(price)}</span>
          <span className="text-xs font-semibold text-success">{discountPercent(price, salePrice)}% off</span>
        </>
      )}
    </span>
  );
}
