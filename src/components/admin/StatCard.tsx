"use client";
import type { LucideIcon } from "lucide-react";
import { CountUp } from "@/components/common/CountUp";

/** Number card with a count-up and a hover lift. Pass `prefix="৳"` for money. */
export function StatCard({ label, value, prefix, suffix, icon: Icon }: {
  label: string; value: number; prefix?: string; suffix?: string; icon?: LucideIcon;
}) {
  return (
    <div className="stat-card card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon && <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-accent"><Icon size={15} /></span>}
      </div>
      <p className="mt-3 font-heading text-3xl font-extrabold tracking-tight"><CountUp to={value} prefix={prefix} suffix={suffix} /></p>
    </div>
  );
}
