import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/common/Providers";
import { seoDefaults, siteUrl } from "@/config/seo";
import { storeConfig } from "@/config/store";

// Only the weights we use, swapped in so text shows immediately.
const heading = Manrope({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-heading", display: "swap" });
const body = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: seoDefaults.title, template: seoDefaults.titleTemplate },
  description: seoDefaults.description,
  openGraph: { type: "website", siteName: storeConfig.name, title: seoDefaults.title, description: seoDefaults.description },
  twitter: { card: "summary_large_image", title: seoDefaults.title, description: seoDefaults.description },
};
export const viewport: Viewport = { themeColor: "#171717", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Organization structured data (JSON-LD).
  const org = { "@context": "https://schema.org", "@type": "Organization", name: storeConfig.name, url: siteUrl, email: storeConfig.contact.email };
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
