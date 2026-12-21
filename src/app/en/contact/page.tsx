import type { Metadata } from "next";
import ContactPage from "@/components/pages/ContactPage";
import { contactEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): the page copy is the English text inside
// ContactPage.tsx; the SEO copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/contact", contactEn.seo);

export default function Page() {
  return <ContactPage lang="en" />;
}
