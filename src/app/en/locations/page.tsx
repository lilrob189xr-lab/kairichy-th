import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { locationsEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
// CTR update (owner-approved 2026-12-23): new <title> and meta description.
// Share text (og/twitter) matches the new title and meta description (owner-approved 2026-12-23), overridden here only.
const pageTitle = "Jewelry Store Central Phuket Floresta & Gold Naka | KAI RICHY";
const pageDescription =
  "Map of 2 Phuket branches: KAI RICHY gold and diamond shop, Central Floresta 3rd floor (10:00–20:00), and RICHY GOLD at Naka Market (09:00–19:30).";
const baseMetadata = enMetadata("/locations", locationsEn.seo);

export const metadata: Metadata = {
  ...baseMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  openGraph: { ...baseMetadata.openGraph, title: pageTitle, description: pageDescription },
  twitter: { ...baseMetadata.twitter, title: pageTitle, description: pageDescription },
};

export default function Page() {
  return <LocationsPage lang="en" />;
}
