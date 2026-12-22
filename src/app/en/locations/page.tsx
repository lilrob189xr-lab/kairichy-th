import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { locationsEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
// CTR update (owner-approved 2026-12-23): new <title> and meta description only.
// Open Graph and Twitter keep the previous strings from locationsEn.seo.
export const metadata: Metadata = {
  ...enMetadata("/locations", locationsEn.seo),
  title: { absolute: "Jewelry Store Central Phuket Floresta & Gold Naka | KAI RICHY" },
  description:
    "Map of 2 Phuket branches: KAI RICHY gold and diamond shop, Central Floresta 3rd floor (10:00–20:00), and RICHY GOLD at Naka Market (09:00–19:30).",
};

export default function Page() {
  return <LocationsPage lang="en" />;
}
