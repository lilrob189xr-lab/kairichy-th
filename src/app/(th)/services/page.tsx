import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import ServicesPage from "@/components/pages/ServicesPage";
import "../../services.css";

// Search intent: "what services does KAI RICHY offer" (overview). Buying details live on /we-buy, so this title
// does not target the "รับซื้อทอง ภูเก็ต" keyword. Absolute: it already ends with the brand.
const pageTitle = { absolute: "บริการ KAI RICHY ภูเก็ต | รับซื้อ เทิร์น หลอมทอง ตรวจทอง X-Ray รับฝากขาย" };
const pageDescription =
  "รวมบริการของ KAI RICHY ในภูเก็ต: รับซื้อและเทิร์น (ดูรายละเอียดที่หน้า WE BUY) ตรวจทองด้วยเครื่อง X-Ray หลอมทองที่ RICHY GOLD รับฝากขาย และซ่อมแซมดูแลเครื่องประดับ ที่เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/services", pageSocial("/services", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <ServicesPage lang="th" />;
}
