import type { Metadata } from "next";
import RichyGoldEnPage from "@/components/pages/RichyGoldEnPage";
import { richyGoldEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-18, review RG-01 to RG-46): copy lives in src/data/en-pages.ts.
// CTR draft for preview (owner asked for an English draft 2026-12-23, preview only, not approved for production).
// Only <title> and meta description change. Open Graph and Twitter are built from the same title/description by
// enMetadata, so the share text follows the new strings automatically. richyGoldEn.seo itself is unchanged.
const pageTitle = "Gold Melting Phuket, Gold Buying at Naka Market | RICHY GOLD";
const pageDescription =
  "RICHY GOLD, gold melting shop at Naka Market, Phuket. Gold buying and X-Ray purity testing. Open daily 09:00–19:30. Call 082-974-4242.";

export const metadata: Metadata = enMetadata("/richy-gold", {
  ...richyGoldEn.seo,
  title: pageTitle,
  description: pageDescription,
});

export default function Page() {
  return <RichyGoldEnPage />;
}

// P1 gold price SSR (owner-approved 2026-12-20): regenerate so the reference price in the first HTML stays fresh.
export const revalidate = 300;
