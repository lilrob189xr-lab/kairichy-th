import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import LocationsPage from "@/components/pages/LocationsPage";

// Local SEO Quick Win (owner-approved 2026-12-20): match "ร้านทอง เซ็นทรัลภูเก็ต" searches and name the Naka gold-melting branch.
// CTR update (owner-approved 2026-12-23): shorter <title> and meta description only.
// og/twitter keep the previous strings below, so share cards are unchanged.
const pageTitle = { absolute: "ร้านทอง ร้านเพชร เซ็นทรัลภูเก็ต ฟลอเรสต้า | KAI RICHY" };
const pageDescription =
  "ที่ตั้งร้านทอง ร้านเพชร KAI RICHY เซ็นทรัลภูเก็ต ฟลอเรสต้า ชั้น 3 ตรงข้าม Boots เปิดทุกวัน 10:00–20:00 และร้านหลอมทอง RICHY GOLD ตลาดท้ายรถนาคา 09:00–19:30";
const shareTitle = { absolute: "ร้านทอง เซ็นทรัล ภูเก็ต ฟลอเรสต้า และร้านหลอมทอง นาคา | KAI RICHY" };
const shareDescription =
  "ร้านทอง ร้านเพชรในเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 ตรงข้าม Boots (10:00–20:00) และ RICHY GOLD ร้านหลอมทอง ตลาดท้ายรถนาคา (09:00–19:30) เปิดทุกวัน ดูแผนที่และโทรได้";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/locations", pageSocial("/locations", { title: shareTitle, description: shareDescription })),
};

export default function Page() {
  return <LocationsPage lang="th" />;
}
