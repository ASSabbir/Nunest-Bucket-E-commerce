import type { Metadata } from "next";

// Admin is never indexed (also disallowed in robots.ts and sent with an X-Robots-Tag header).
export const metadata: Metadata = { title: { absolute: "Admin | Nunest Bucket" }, robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
