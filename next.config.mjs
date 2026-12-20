// Supabase origin the admin screens talk to (same default as src/lib/supabase-config.ts).
const supabaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://waaspffxykxvoxgdmplt.supabase.co").origin;
const dev = process.env.NODE_ENV !== "production";

// /admin only: no framing (clickjacking), no referrer, no MIME sniffing, and a
// CSP that lets the page talk only to this site and Supabase. Next.js needs
// inline scripts ('unsafe-inline'); the dev server also needs eval.
const adminCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigin}${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Public routes: baseline clickjacking, MIME-sniffing, referrer, and permissions hardening.
// /admin overrides these below with stricter rules (DENY, no-referrer, full admin CSP, noindex).
const publicSecurityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const adminHeaders = [
  { key: "Content-Security-Policy", value: adminCsp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Two root layouts ((th) and en): unknown URLs use src/app/global-not-found.tsx so the 404 keeps the site chrome.
  experimental: { globalNotFound: true },
  images: { formats: ["image/avif", "image/webp"] },
  // /sitemap used to return 404; the generated sitemap lives at /sitemap.xml
  async redirects() {
    return [
      { source: "/sitemap", destination: "/sitemap.xml", permanent: true },
      // Privacy Policy lives at /privacy (Thai) and /en/privacy (English).
      { source: "/privacy-policy", destination: "/privacy", permanent: true },
      { source: "/en/privacy-policy", destination: "/en/privacy", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: publicSecurityHeaders },
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      // Self-hosted font files carry a content hash in their name, so they never change in place.
      { source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};
export default nextConfig;
