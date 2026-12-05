import type { Metadata, Viewport } from "next";
import "../globals.css";
import "../gold-marble.css";
import SiteBody from "@/components/layout/SiteBody";
import { fontClassNames } from "../fonts";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "KAI RICHY | Fine Jewellery, Gold & Diamonds in Phuket", template: "%s | KAI RICHY" },
  description:
    "KAI RICHY presents gold, diamonds and jewellery, with precious-metal services, at two branches in Phuket: Central Phuket Floresta and RICHY GOLD at Naka Market.",
  openGraph: { type: "website", locale: "en_GB", alternateLocale: ["th_TH"], siteName: "KAI RICHY" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

// English root layout (draft, Phase: English SEO Pages). Only the four pages listed in src/lib/i18n-routes.ts live here.
export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontClassNames}>
      <SiteBody lang="en">{children}</SiteBody>
    </html>
  );
}
