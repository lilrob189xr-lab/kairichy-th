import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { homeEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
// Catalog pages are rebuilt from the database at most every 5 minutes (ISR), like the Thai home page.
export const revalidate = 300;

export const metadata: Metadata = enMetadata("/", homeEn.seo);

export default function Page() {
  return <HomePage lang="en" />;
}
