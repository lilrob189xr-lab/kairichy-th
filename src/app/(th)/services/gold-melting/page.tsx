import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import GoldMeltingPage from "@/components/pages/GoldMeltingPage";
import "../../../services.css";

// Search intent: the service itself (บริการหลอมทอง, หลอมทองภูเก็ต). The shop page is /richy-gold.
const pageTitle = { absolute: "บริการหลอมทองคืออะไร ขั้นตอนและคำถามที่พบบ่อย | RICHY GOLD" };
const pageDescription =
  "ทำความรู้จักบริการหลอมทองของ RICHY GOLD: การหลอมทองคืออะไร เหมาะกับทองแบบไหน ให้บริการเฉพาะสาขาตลาดท้ายรถนาคา พร้อมคำถามที่พบบ่อย โทร 082-974-4242 หรือสอบถามทาง LINE";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/services/gold-melting", pageSocial("/services/gold-melting", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <GoldMeltingPage lang="th" />;
}
