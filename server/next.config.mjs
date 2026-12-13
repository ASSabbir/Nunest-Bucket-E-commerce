/** API-only Next.js app. No pages are served. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: "standalone",
  serverExternalPackages: ["@node-rs/argon2", "postgres", "ioredis", "sanitize-html", "@aws-sdk/client-s3", "@electric-sql/pglite", "drizzle-orm"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Pages are not used; send anything else to a clean 404 JSON from the API handlers.
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
