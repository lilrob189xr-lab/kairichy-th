import type { Metadata } from "next";
import GoldMeltingPage from "@/components/pages/GoldMeltingPage";
import { meltingEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../../services.css";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/services/gold-melting", meltingEn.seo);

export default function Page() {
  return <GoldMeltingPage lang="en" />;
}
