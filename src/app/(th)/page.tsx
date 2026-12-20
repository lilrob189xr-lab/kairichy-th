import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import HomePage from "@/components/pages/HomePage";

// Search Console (2026-12-05): customers search "ร้านทอง เซ็นทรัลภูเก็ต" and the founder's name ("คุณไก่ริชชี่").
// Local SEO Quick Win (owner-approved 2026-12-20): the home page ranks for "ร้านทองใกล้ฉัน" and "ร้านหลอมทองใกล้ฉัน".
const pageTitle = { absolute: "KAI RICHY ไก่ ริชชี่ | ร้านทอง ร้านเพชร ร้านหลอมทอง ภูเก็ต" };
const pageDescription =
  "KAI RICHY ไก่ ริชชี่ ร้านทอง ร้านเพชร ภูเก็ต 2 สาขา: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD ร้านหลอมทอง ตลาดท้ายรถนาคา รับซื้อทอง เพชร นาฬิกา ตรวจ X-Ray สอบถามทาง LINE";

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
