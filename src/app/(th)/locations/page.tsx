import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import LocationsPage from "@/components/pages/LocationsPage";

// Local SEO Quick Win (owner-approved 2026-12-20): match "ร้านทอง เซ็นทรัลภูเก็ต" searches and name the Naka gold-melting branch.
const pageTitle = { absolute: "ร้านทอง เซ็นทรัล ภูเก็ต ฟลอเรสต้า และร้านหลอมทอง นาคา | KAI RICHY" };
const pageDescription =
  "ร้านทอง ร้านเพชรในเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 ตรงข้าม Boots เปิดทุกวัน 10:00–20:00 และ RICHY GOLD ร้านหลอมทอง ตลาดท้ายรถนาคา เปิดทุกวัน 09:00–19:30 ดูแผนที่ โทร และนำทางได้ทันที";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/locations", pageSocial("/locations", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <LocationsPage lang="th" />;
}
