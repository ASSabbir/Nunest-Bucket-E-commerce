import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountClient } from "@/components/storefront/AccountClient";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default function AccountPage() {
  return <Suspense><AccountClient /></Suspense>;
}
