import type { Metadata } from "next";
import WeBuyPage from "@/components/pages/WeBuyPage";
import { weBuyEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// DRAFT English page: copy lives in src/data/en-pages.ts and awaits owner approval before production.
export const metadata: Metadata = enMetadata("/we-buy", weBuyEn.seo);

export default function Page() {
  return <WeBuyPage lang="en" />;
}
