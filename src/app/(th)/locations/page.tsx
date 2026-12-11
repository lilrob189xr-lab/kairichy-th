import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import LocationsPage from "@/components/pages/LocationsPage";

const pageTitle = { absolute: "ร้านทอง เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดนาคา | สาขา KAI RICHY" };
const pageDescription =
  "ร้านทอง KAI RICHY ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 (ตรงข้าม Boots) และ RICHY GOLD ริชชี่โกลด์ หลอมทอง ตลาดท้ายรถนาคา ที่อยู่ เวลาเปิดทำการ เบอร์โทรศัพท์ และแผนที่";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/locations", pageSocial("/locations", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <LocationsPage lang="th" />;
}
