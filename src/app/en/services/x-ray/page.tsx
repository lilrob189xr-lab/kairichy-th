import type { Metadata } from "next";
import XRayPage from "@/components/pages/XRayPage";
import { localeAlternates } from "@/lib/i18n-routes";

// DRAFT English page: wording awaits owner approval before production.
const title = "X-Ray Precious Metal Testing in Phuket | KAI RICHY";
const description =
  "Non-destructive precious metal testing with an X-Ray machine, available at both KAI RICHY branches in Phuket: Central Phuket Floresta and Naka Market.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: localeAlternates("/services/x-ray", "en"),
  openGraph: { type: "website", locale: "en_US", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title, description, url: "/en/services/x-ray" },
};

export default function Page() {
  return <XRayPage lang="en" />;
}
