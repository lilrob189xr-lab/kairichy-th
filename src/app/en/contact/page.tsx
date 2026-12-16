import type { Metadata } from "next";
import ContactPage from "@/components/pages/ContactPage";
import { contactEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: the page copy is the English text already inside ContactPage.tsx; the SEO copy lives in
// src/data/en-pages.ts. Both await owner approval before production.
export const metadata: Metadata = enMetadata("/contact", contactEn.seo);

export default function Page() {
  return <ContactPage lang="en" />;
}
