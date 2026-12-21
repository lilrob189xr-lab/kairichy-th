import type { Metadata } from "next";
import NotFoundBody from "@/components/pages/NotFoundBody";

// Shown when an English page calls notFound(), e.g. /en/products/<slug> for a product without an English page.
// Next.js sends 404 and noindex. Unknown URLs elsewhere still use app/global-not-found.tsx.
export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <NotFoundBody lang="en" />;
}
