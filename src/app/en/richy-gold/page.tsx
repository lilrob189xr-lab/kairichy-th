import type { Metadata } from "next";
import RichyGoldEnPage from "@/components/pages/RichyGoldEnPage";
import { richyGoldEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-18, review RG-01 to RG-46): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/richy-gold", richyGoldEn.seo);

export default function Page() {
  return <RichyGoldEnPage />;
}

// P1 gold price SSR (owner-approved 2026-12-20): regenerate so the reference price in the first HTML stays fresh.
export const revalidate = 300;
