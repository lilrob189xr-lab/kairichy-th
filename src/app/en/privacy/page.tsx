import type { Metadata } from "next";
import PrivacyPage from "@/components/pages/PrivacyPage";
import { enMetadata } from "@/lib/en-metadata";
import type { PageSeo } from "@/data/en-pages";

// English Privacy Policy page. Body: src/components/pages/PrivacyPage.tsx (shared with /privacy).
const privacyEnSeo: PageSeo = {
  title: "Privacy Policy | KAI RICHY Phuket",
  description:
    "Privacy Policy of KAI RICHY in Phuket under Thailand's PDPA: how we collect, use and protect personal data, cookies, your rights and how to contact us.",
  ogImage: { src: "/images/brand/og-default.jpg", width: 1200, height: 630, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" },
  keywords: { primary: "KAI RICHY privacy policy", secondary: ["PDPA Phuket jewellery shop"] },
};

export const metadata: Metadata = enMetadata("/privacy", privacyEnSeo);

export default function Page() {
  return <PrivacyPage lang="en" />;
}
