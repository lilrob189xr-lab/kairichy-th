import type { Metadata } from "next";
import TermsPage from "@/components/pages/TermsPage";
import { enMetadata } from "@/lib/en-metadata";
import type { PageSeo } from "@/data/en-pages";

const termsEnSeo: PageSeo = {
  title: "Terms of Use | KAI RICHY Phuket",
  description:
    "Terms of Use for kairichy.com, including use of Google Maps features, content and Google reviews.",
  ogImage: {
    src: "/images/brand/og-default.jpg",
    width: 1200,
    height: 630,
    alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value",
  },
  keywords: { primary: "KAI RICHY terms of use", secondary: ["Google Maps terms kairichy.com"] },
};

export const metadata: Metadata = enMetadata("/terms", termsEnSeo);

export default function Page() {
  return <TermsPage lang="en" />;
}
