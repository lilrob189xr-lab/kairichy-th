import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { localeAlternates } from "@/lib/i18n-routes";

// DRAFT English page: wording awaits owner approval before production.
const title = "Our Branches in Phuket | KAI RICHY";
const description =
  "Two branches in Phuket: KAI RICHY at Central Phuket Floresta (3rd floor) and RICHY GOLD at Naka Market. Addresses, opening hours and phone numbers.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: localeAlternates("/locations", "en"),
  openGraph: { type: "website", locale: "en_US", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title, description, url: "/en/locations" },
};

export default function Page() {
  return <LocationsPage lang="en" />;
}
