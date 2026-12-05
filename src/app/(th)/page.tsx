import type { Metadata } from "next";
import HomePage from "@/components/pages/HomePage";
import { localeAlternates } from "@/lib/i18n-routes";

const title = "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต";
const description = "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: localeAlternates("/", "th"),
  openGraph: { type: "website", locale: "th_TH", alternateLocale: ["en_GB"], siteName: "KAI RICHY", title, description, url: "/" },
};

export default function Page() {
  return <HomePage lang="th" />;
}
