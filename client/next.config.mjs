/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Real product photos can come from any https host once you add them.
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost", port: "4000" }, // images uploaded to the local backend (development)
    ],
  },
  // Run `npm run typecheck` to see type errors; they never block a deploy build.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  // Smaller bundles: only import the icons / charts that are actually used.
  experimental: { optimizePackageImports: ["lucide-react", "recharts"] },
  async headers() {
    return [
      // Long cache for files you drop into /public (images, videos, icons).
      {
        source: "/:folder(images|videos|icons)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Admin must never be indexed.
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;