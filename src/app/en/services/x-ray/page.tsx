import type { Metadata } from "next";
import XRayPage from "@/components/pages/XRayPage";
import { xrayEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/services/x-ray", xrayEn.seo);

export default function Page() {
  return <XRayPage lang="en" />;
}
