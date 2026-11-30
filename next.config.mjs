/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // /sitemap used to return 404; the generated sitemap lives at /sitemap.xml
  async redirects() {
    return [{ source: "/sitemap", destination: "/sitemap.xml", permanent: true }];
  },
};
export default nextConfig;
