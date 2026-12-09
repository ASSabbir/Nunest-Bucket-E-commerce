"use client";
import Link from "next/link";
import { storeConfig } from "@/config/store";
import { useAnnouncements } from "@/hooks/useCatalog";
import type { Announcement } from "@/types";

/** Top bar with a slowly scrolling ticker. The messages are edited in Admin > Top bar. */
export function AnnouncementBar({ initial }: { initial: Announcement[] }) {
  const { data = [] } = useAnnouncements(initial);
  const messages = data.length ? data : storeConfig.announcements.map((text, i) => ({ id: String(i), text, active: true, position: i } as Announcement));
  const items = [...messages, ...messages];

  return (
    <div className="marquee overflow-hidden bg-primary py-2.5 text-xs text-primary-foreground sm:text-[13px]" aria-label={messages.map((m) => m.text).join(". ")}>
      <div className="marquee-track" style={{ animationDuration: `${Math.max(30, messages.length * 14)}s` }}>
        {items.map((m, i) => (
          <span key={i} className="flex shrink-0 items-center px-8" aria-hidden={i >= messages.length}>
            {m.link ? <Link href={m.link} className="link-underline">{m.text}</Link> : m.text}
            <span className="ml-16 text-accent">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
