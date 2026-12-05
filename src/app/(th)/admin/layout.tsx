import type { Metadata } from "next";

// Admin pages are never cached or prerendered: every request is rendered fresh
// (Cache-Control: no-store). Security headers for /admin are in next.config.mjs.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
