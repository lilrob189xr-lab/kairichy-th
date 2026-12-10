import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import HomePage from "@/components/pages/HomePage";

// Search Console (2026-12-05): customers search "ร้านทอง เซ็นทรัลภูเก็ต" and the founder's name ("คุณไก่ริชชี่").
const pageTitle = { absolute: "KAI RICHY (ไก่ ริชชี่) | ร้านทอง ร้านเพชร เซ็นทรัล ภูเก็ต" };
const pageDescription =
  "KAI RICHY (ไก่ ริชชี่) ร้านทอง ร้านเพชร และเครื่องประดับในภูเก็ต ที่ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 และ RICHY GOLD ร้านหลอมทอง ตลาดท้ายรถนาคา รับซื้อทอง เพชร นาฬิกา ตรวจสอบด้วยเครื่อง X-Ray สอบถามทาง LINE";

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
