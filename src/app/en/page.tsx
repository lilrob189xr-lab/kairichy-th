import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { homeEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/", homeEn.seo);

export default function Page() {
  return <HomePage lang="en" />;
}
