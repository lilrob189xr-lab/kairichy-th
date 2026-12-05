import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./fonts.css";
import "./globals.css";
import "./gold-marble.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileDock from "@/components/layout/MobileDock";
import FloatingContact from "@/components/layout/FloatingContact";
import { LangProvider } from "@/components/i18n/LangProvider";
import { siteUrl } from "@/lib/site";
import { defaultSocial } from "@/lib/seo";
import { Analytics } from "@vercel/analytics/next";

// Fonts are self-hosted (src/app/fonts.css + public/fonts/), generated from the former next/font/google output so
// faces, unicode ranges and fallback metrics are unchanged. Builds no longer download from Google Fonts, which
// intermittently returned URLs next/font could not parse and failed the build. Preload the same 6 first-screen
// files as before: Cormorant + Inter latin, IBM Plex Sans Thai (thai subset) 300-600. Noto Sans Thai stays unpreloaded.
const preloadFonts = [
  "cormorant-garamond-7b89a4fd5e90ede0",
  "inter-e4af272ccee01ff0",
  "ibm-plex-sans-thai-672d4d9b9d8d459a",
  "ibm-plex-sans-thai-4e2312c98e240c05",
  "ibm-plex-sans-thai-bfdf244a9384e8b2",
  "ibm-plex-sans-thai-5fcb63deed33aab6",
];

const defaultTitle = "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต";
const defaultDescription =
  "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และริชชี่โกลด์หลอมทอง ตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: defaultTitle, template: "%s | KAI RICHY" },
  description: defaultDescription,
  ...defaultSocial(defaultTitle, defaultDescription),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  for (const f of preloadFonts) preload(`/fonts/${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="th">
      <body>
        <LangProvider>
          <a href="#main" className="skip-link">ข้ามไปยังเนื้อหา</a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <MobileDock />
          <FloatingContact />
        </LangProvider>
        <Analytics />
      </body>
    </html>
  );
}
