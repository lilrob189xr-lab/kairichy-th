import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { locationsEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/locations", locationsEn.seo);

export default function Page() {
  return <LocationsPage lang="en" />;
}
