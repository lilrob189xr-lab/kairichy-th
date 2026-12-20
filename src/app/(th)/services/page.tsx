import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import ServicesPage from "@/components/pages/ServicesPage";
import "../../services.css";

// Search intent: "what services does KAI RICHY offer" (overview). Buying details live on /we-buy, so this title
// does not target the "รับซื้อทอง ภูเก็ต" keyword. Absolute: it already ends with the brand.
const pageTitle = { absolute: "บริการร้านจิวเวลรี่ภูเก็ต: รับซื้อ หลอมทอง X-Ray | KAI RICHY" };
const pageDescription =
  "บริการของ KAI RICHY ในภูเก็ต: รับซื้อและเทิร์นทอง เพชร นาฬิกา ตรวจทอง X-Ray หลอมทองที่ RICHY GOLD รับฝากขาย ที่เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/services", pageSocial("/services", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <ServicesPage lang="th" />;
}

// P1 gold price SSR (owner-approved 2026-12-20): regenerate so the reference price in the first HTML stays fresh.
export const revalidate = 300;
