import type { Metadata, Viewport } from "next";
import "../fonts.css";
import "../globals.css";
import "../gold-marble.css";
import "../contact-tone.css";
import SiteBody from "@/components/layout/SiteBody";
import { siteUrl, googleSiteVerification } from "@/lib/site";
import { siteIcons, defaultSocial } from "@/lib/seo";

const defaultTitle = "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต";
const defaultDescription =
  "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และริชชี่โกลด์ หลอมทอง ตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
  title: { default: defaultTitle, template: "%s | KAI RICHY" },
  description: defaultDescription,
  icons: siteIcons,
  ...defaultSocial(defaultTitle, defaultDescription),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

// Thai root layout. All Thai pages live in this (th) route group; their URLs are unchanged.
// English pages have their own root layout in src/app/en so that <html lang> is correct in the server HTML.
export default function ThaiRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <SiteBody lang="th">{children}</SiteBody>
    </html>
  );
}
