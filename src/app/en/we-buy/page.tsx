import type { Metadata } from "next";
import WeBuyPage from "@/components/pages/WeBuyPage";
import { weBuyEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-17, review of 137 lines): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/we-buy", weBuyEn.seo);

export default function Page() {
  return <WeBuyPage lang="en" />;
}
