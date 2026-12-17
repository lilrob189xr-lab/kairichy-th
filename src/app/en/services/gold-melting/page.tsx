import type { Metadata } from "next";
import GoldMeltingPage from "@/components/pages/GoldMeltingPage";
import { meltingEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../../services.css";

// English page (owner-approved 2026-12-17): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/services/gold-melting", meltingEn.seo);

export default function Page() {
  return <GoldMeltingPage lang="en" />;
}
