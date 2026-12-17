import type { Metadata } from "next";
import XRayPage from "@/components/pages/XRayPage";
import { xrayEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/services/x-ray", xrayEn.seo);

export default function Page() {
  return <XRayPage lang="en" />;
}
