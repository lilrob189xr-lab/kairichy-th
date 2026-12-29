import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import HomePage from "@/components/pages/HomePage";

// Search Console (2026-12-05): customers search "ร้านทอง เซ็นทรัลภูเก็ต" and the founder's name ("คุณไก่ริชชี่").
// Local SEO Quick Win (owner-approved 2026-12-20): the home page ranks for "ร้านทองใกล้ฉัน" and "ร้านหลอมทองใกล้ฉัน".
// CTR update (owner-approved 2026-12-23): new <title> and meta description.
// Share text (og/twitter) matches the new title and meta description (owner-approved 2026-12-23).
const pageTitle = { absolute: "ร้านทอง ร้านเพชร เซ็นทรัลภูเก็ต และหลอมทองนาคา | KAI RICHY ไก่ ริชชี่" };
const pageDescription =
  "ร้านทอง ร้านเพชรในภูเก็ต ที่เซ็นทรัลฟลอเรสต้า ชั้น 3 เปิดทุกวัน 10:00–20:00 รับซื้อทอง เพชร นาฬิกา และร้านหลอมทอง RICHY GOLD ตลาดท้ายรถนาคา 09:00–19:30 ทัก LINE หรือโทรได้เลย";

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/", pageSocial("/", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <HomePage lang="th" />;
}
