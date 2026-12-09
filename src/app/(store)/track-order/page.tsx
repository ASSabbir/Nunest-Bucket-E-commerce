import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderClient } from "@/components/storefront/TrackOrderClient";

export const metadata: Metadata = { title: "Track your order", description: "Look up your order with its number and phone number.", alternates: { canonical: "/track-order" } };

export default function TrackOrderPage() {
  return <Suspense><TrackOrderClient /></Suspense>;
}
