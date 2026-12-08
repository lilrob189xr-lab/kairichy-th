import type { Metadata } from "next";
import AboutPage from "@/components/pages/AboutPage";
import { aboutEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English About page: owner-approved translation (2026-12-08). Copy lives in AboutPage.tsx and src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/about", aboutEn.seo);

export default function Page() {
  return <AboutPage lang="en" />;
}
