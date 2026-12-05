import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { homeEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
// Catalog pages are rebuilt from the database at most every 5 minutes (ISR), like the Thai home page.
export const revalidate = 300;

export const metadata: Metadata = enMetadata("/", homeEn.seo);

export default function Page() {
  return <HomePage lang="en" />;
}
