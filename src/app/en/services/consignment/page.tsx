import type { Metadata } from "next";
import ConsignmentPage from "@/components/pages/ConsignmentPage";
import { consignmentEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../../services.css";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/services/consignment", consignmentEn.seo);

export default function Page() {
  return <ConsignmentPage lang="en" />;
}
