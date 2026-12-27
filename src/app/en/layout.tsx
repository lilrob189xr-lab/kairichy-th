import type { Metadata, Viewport } from "next";
import "../fonts.css";
import "../globals.css";
import "../gold-marble.css";
import "../contact-tone.css";
import SiteBody from "@/components/layout/SiteBody";
import { siteUrl, googleSiteVerification } from "@/lib/site";
import { siteIcons, defaultShareImage } from "@/lib/seo";

const defaultTitle = "KAI RICHY | Fine Jewellery, Gold & Diamonds in Phuket";
const defaultDescription =
  "KAI RICHY presents gold, diamonds and jewellery, with precious-metal services, at two branches in Phuket: Central Phuket Floresta and RICHY GOLD at Naka Market.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
  title: { default: defaultTitle, template: "%s | KAI RICHY" },
  description: defaultDescription,
  icons: siteIcons,
  openGraph: { type: "website", locale: "en_GB", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title: defaultTitle, description: defaultDescription, images: [{ ...defaultShareImage, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" }] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

// English root layout. Only the pages listed in src/lib/i18n-routes.ts live here.
export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <SiteBody lang="en">{children}</SiteBody>
    </html>
  );
}
