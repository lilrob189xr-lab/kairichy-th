import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, IBM_Plex_Sans_Thai, Noto_Sans_Thai } from "next/font/google";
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

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Preload only what the first screen needs (6 files instead of 11). `subsets` picks what is preloaded; every
// subset stays declared and loads on demand. Latin text uses Inter first, so Plex's Latin files are not
// preloaded, and Noto Sans Thai is only a fallback for glyphs Plex lacks.
const plexThai = IBM_Plex_Sans_Thai({ subsets: ["thai"], weight: ["300", "400", "500", "600"], variable: "--font-plex-thai", display: "swap" });
const notoThai = Noto_Sans_Thai({ subsets: ["thai"], variable: "--font-noto-thai", display: "swap", preload: false });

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
  return (
    <html lang="th" className={`${cormorant.variable} ${inter.variable} ${plexThai.variable} ${notoThai.variable}`}>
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
