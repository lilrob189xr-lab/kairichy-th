import type { ReactNode } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileDock from "@/components/layout/MobileDock";
import FloatingContact from "@/components/layout/FloatingContact";
import { LangProvider } from "@/components/i18n/LangProvider";
import { Analytics } from "@vercel/analytics/next";

/** Page chrome shared by the Thai and English root layouts (same markup as before the English routes were added). */
export default function SiteBody({ lang, children }: { lang: "th" | "en"; children: ReactNode }) {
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
    </body>
  );
}
