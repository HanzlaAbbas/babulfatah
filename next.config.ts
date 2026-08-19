import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // P0 FIX #2: Type errors must fail the production build. They were previously
  // silently ignored, which shipped broken code to users. (Next.js 16 no longer
  // runs ESLint during `next build`, so no eslint key is needed.)
  typescript: {
    ignoreBuildErrors: false,
  },
  // P0 FIX #2: Re-enable React strict mode to catch unsafe lifecycle/side-effect
  // bugs during development.
  reactStrictMode: true,
  poweredByHeader: false,

  // ── Security headers (P1 hardening bundled with P0) ───────────────
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },

  // ── P0 FIX #4: Consolidate duplicate product routes ───────────────
  // /buy/[slug] was a second, near-identical product page that caused
  // duplicate-content / split-link-equity issues. All traffic and SEO
  // authority is now consolidated onto the canonical /shop/[slug] page.
  async redirects() {
    return [
      {
        source: "/buy/:slug",
        destination: "/shop/:slug",
        permanent: true,
      },
    ];
  },

  // ── Image Optimization ──────────────────────────────────────────────
  // Configure allowed remote image sources for next/image.
  // Product images should be migrated onto the first-party / Cloudinary
  // domains below; the competitor domains are retained only until the
  // import mirroring is complete.
  images: {
    qualities: [75, 80, 85, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'babulfatah.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.babulfatah.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.s3.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.cloudfront.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'darussalam.pk',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.shopify.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'web.archive.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'babussalam.pk',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'zamzampublishers.com.pk',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
