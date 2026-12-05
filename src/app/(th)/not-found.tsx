import type { Metadata } from "next";
import NotFoundBody from "@/components/pages/NotFoundBody";

// Shown when a Thai page calls notFound(), e.g. a product that is no longer on the site. Next.js sends 404 and noindex.
export const metadata: Metadata = { title: "ไม่พบหน้าที่คุณค้นหา" };

export default function NotFound() {
  return <NotFoundBody />;
}
