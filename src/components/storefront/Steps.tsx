import { Check } from "lucide-react";
import { cn } from "@/lib/format";

const steps = ["Bag", "Details", "Confirmation"];

/** Checkout progress indicator. `current` is 1, 2 or 3. */
export function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mt-6 flex items-center gap-3 text-sm" aria-label="Checkout progress">
      {steps.map((label, i) => {
        const n = i + 1, done = n < current, now = n === current;
        return (
          <li key={label} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
            <span className={cn("grid h-8 w-8 place-items-center rounded-full border text-xs font-bold transition-colors", done ? "border-foreground bg-foreground text-primary-foreground" : now ? "border-foreground" : "border-border text-muted")}>{done ? <Check size={14} /> : n}</span>
            <span className={cn("hidden sm:inline", now ? "font-semibold" : "text-muted")}>{label}</span>
            {n < steps.length && <span className={cn("h-px w-8 sm:w-14", done ? "bg-foreground" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}
