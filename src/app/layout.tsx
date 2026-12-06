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
import { verification } from "@/data/official";
import { siteJsonLd } from "@/lib/structured-data";
import { brand } from "@/data/brand";
import { Analytics } from "@vercel/analytics/next";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plexThai = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex-thai", display: "swap" });
const notoThai = Noto_Sans_Thai({ subsets: ["thai"], variable: "--font-noto-thai", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต", template: "%s | KAI RICHY" },
  description:
    "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และริชชี่โกลด์หลอมทอง ตลาดท้ายรถนาคา",
  applicationName: "KAI RICHY",
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "KAI RICHY",
    images: [{ url: brand.logoArtwork.src, width: brand.logoArtwork.width, height: brand.logoArtwork.height, alt: brand.logoArtwork.alt }],
  },
  twitter: { card: "summary" },
  verification: {
    ...(verification.google ? { google: verification.google } : {}),
    ...(verification.facebook ? { other: { "facebook-domain-verification": verification.facebook } } : {}),
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${cormorant.variable} ${inter.variable} ${plexThai.variable} ${notoThai.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd()) }} />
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
