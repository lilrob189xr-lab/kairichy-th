import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import LocationsPage from "@/components/pages/LocationsPage";

const pageTitle = { absolute: "ร้านเพชร ร้านทอง ฟลอเรสต้า และตลาดนาคา ภูเก็ต | KAI RICHY" };
const pageDescription =
  "KAI RICHY ร้านจิวเวลรี่และร้านเพชร ชั้น 3 เซ็นทรัล ภูเก็ต ฟลอเรสต้า (ตรงข้าม Boots) และ RICHY GOLD หลอมทอง ตลาดท้ายรถนาคา ที่อยู่ เวลาเปิด เบอร์โทร และแผนที่";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/locations", pageSocial("/locations", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <LocationsPage lang="th" />;
}
