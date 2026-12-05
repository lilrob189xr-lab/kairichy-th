import type { Metadata } from "next";
import WeBuyPage from "@/components/pages/WeBuyPage";
import { localeAlternates } from "@/lib/i18n-routes";

// DRAFT English page: wording awaits owner approval before production.
const title = "We Buy Gold, Diamonds & Luxury Watches in Phuket | KAI RICHY";
const description =
  "KAI RICHY buys gold, diamonds, jewelry and pre-owned luxury watches such as Rolex, Patek Philippe and Audemars Piguet in Phuket. X-Ray precious metal testing at both branches. Enquire on LINE or call a branch.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: localeAlternates("/we-buy", "en"),
  openGraph: { type: "website", locale: "en_US", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title, description, url: "/en/we-buy" },
};

export default function Page() {
  return <WeBuyPage lang="en" />;
}
