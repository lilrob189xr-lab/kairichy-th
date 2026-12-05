import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { localeAlternates } from "@/lib/i18n-routes";

// DRAFT English page: wording awaits owner approval before production.
const title = "KAI RICHY | Fine Jewelry, Gold & Diamonds in Phuket";
const description =
  "KAI RICHY presents gold, diamonds and jewelry, with precious-metal services, at two branches in Phuket: Central Phuket Floresta and Naka Market.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: localeAlternates("/", "en"),
  openGraph: { type: "website", locale: "en_US", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title, description, url: "/en" },
};

export default function Page() {
  return <HomePage lang="en" />;
}
