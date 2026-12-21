import type { Metadata } from "next";
import ProductsPage from "@/components/pages/ProductsPage";
import { productsEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import { catalogConfig } from "@/lib/catalog";
import "../../catalog.css";

// English page: the SEO and hero copy live in src/data/en-pages.ts (productsEn), approved by the owner 2026-12-17.
// Same data and refresh as /products: rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  ...enMetadata("/products", productsEn.seo),
  ...(catalogConfig.previewDrafts ? { robots: { index: false, follow: false } } : {}),
};

export default function Page() {
  return <ProductsPage lang="en" />;
}
