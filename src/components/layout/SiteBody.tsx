import type { ReactNode } from "react";
import { preload } from "react-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileDock from "@/components/layout/MobileDock";
import FloatingContact from "@/components/layout/FloatingContact";
import { LangProvider } from "@/components/i18n/LangProvider";
import { Analytics } from "@vercel/analytics/next";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";

// Fonts are self-hosted (src/app/fonts.css + public/fonts/). Preload the same 6 first-screen files as before:
// Cormorant + Inter latin, IBM Plex Sans Thai (thai subset) 300-600. Noto Sans Thai stays unpreloaded.
const preloadFonts = [
  "cormorant-garamond-7b89a4fd5e90ede0",
  "inter-e4af272ccee01ff0",
  "ibm-plex-sans-thai-672d4d9b9d8d459a",
  "ibm-plex-sans-thai-4e2312c98e240c05",
  "ibm-plex-sans-thai-bfdf244a9384e8b2",
  "ibm-plex-sans-thai-5fcb63deed33aab6",
];

/** Page chrome shared by the Thai and English root layouts (same markup as the single root layout before). */
export default function SiteBody({ lang, children }: { lang: "th" | "en"; children: ReactNode }) {
  for (const f of preloadFonts) preload(`/fonts/${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <body>
      <LangProvider>
        <a href="#main" className="skip-link">{lang === "en" ? "Skip to content" : "ข้ามไปยังเนื้อหา"}</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <MobileDock />
        <FloatingContact />
      </LangProvider>
      <Analytics />
      <GoogleAnalytics />
    </body>
  );
}
