import type { Metadata } from "next";
import ConsignmentPage from "@/components/pages/ConsignmentPage";
import { consignmentEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../../services.css";

// English page (owner-approved 2026-12-17): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/services/consignment", consignmentEn.seo);

export default function Page() {
  return <ConsignmentPage lang="en" />;
}
