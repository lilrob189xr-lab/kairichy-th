import type { Metadata } from "next";
import CategoriesPage from "@/components/pages/CategoriesPage";
import { categoriesEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../catalog.css";

// English page (owner-approved 2026-12-18, review rows CT-01 to CT-18): copy lives in src/data/en-pages.ts (categoriesEn).
// Same data and refresh as /categories: rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = enMetadata("/categories", categoriesEn.seo);

export default function Page() {
  return <CategoriesPage lang="en" />;
}
