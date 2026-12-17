import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import GoldMeltingPage from "@/components/pages/GoldMeltingPage";
import "../../../services.css";

// Search intent: the service itself (บริการหลอมทอง, หลอมทองภูเก็ต). The shop page is /richy-gold.
const pageTitle = { absolute: "บริการหลอมทอง ภูเก็ต รายละเอียดและคำถามที่พบบ่อย | RICHY GOLD" };
const pageDescription =
  "รายละเอียดบริการหลอมทองในภูเก็ต ที่ RICHY GOLD (ริชชี่โกลด์ หลอมทอง) ตลาดท้ายรถนาคา: การหลอมทองคืออะไร สาขาที่ให้บริการ และคำถามที่พบบ่อย โทร 082-974-4242 หรือสอบถามทาง LINE";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/services/gold-melting", pageSocial("/services/gold-melting", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <GoldMeltingPage lang="th" />;
}
