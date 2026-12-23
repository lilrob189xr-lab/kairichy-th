import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { homeEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
// Catalog pages are rebuilt from the database at most every 5 minutes (ISR), like the Thai home page.
export const revalidate = 300;

// CTR update (owner-approved 2026-12-23): new <title> and meta description.
// Share text (og/twitter) matches the new title and meta description (owner-approved 2026-12-23), overridden here only.
const pageTitle = "Gold & Diamond Shop in Phuket, Central Floresta | KAI RICHY";
const pageDescription =
  "Gold and diamond shop at Central Phuket Floresta, 3rd floor, open daily 10:00–20:00, and RICHY GOLD gold buying and melting at Naka Market. KAI RICHY";
const baseMetadata = enMetadata("/", homeEn.seo);

export const metadata: Metadata = {
  ...baseMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  openGraph: { ...baseMetadata.openGraph, title: pageTitle, description: pageDescription },
  twitter: { ...baseMetadata.twitter, title: pageTitle, description: pageDescription },
};

export default function Page() {
  return <HomePage lang="en" />;
}
