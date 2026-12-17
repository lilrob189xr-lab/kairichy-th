import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { locationsEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/locations", locationsEn.seo);

export default function Page() {
  return <LocationsPage lang="en" />;
}
