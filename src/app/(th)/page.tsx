import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import HomePage from "@/components/pages/HomePage";

// Search Console (2026-12-05): customers search "ร้านทอง เซ็นทรัลภูเก็ต" and the founder's name ("คุณไก่ริชชี่").
const pageTitle = { absolute: "KAI RICHY ไก่ ริชชี่ | ร้านจิวเวลรี่ ทอง เพชร ภูเก็ต" };
const pageDescription =
  "KAI RICHY ไก่ ริชชี่ ร้านจิวเวลรี่ ทอง เพชร ภูเก็ต 2 สาขา: KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD หลอมทอง ตลาดนาคา รับซื้อทอง เพชร นาฬิกา ตรวจ X-Ray";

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
