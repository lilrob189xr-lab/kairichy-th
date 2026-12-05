import type { Metadata } from "next";
import XRayPage from "@/components/pages/XRayPage";
import { localeAlternates } from "@/lib/i18n-routes";

export const metadata: Metadata = {
  title: "ตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray",
  description: "บริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน ให้บริการที่สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า และสาขาตลาดท้ายรถนาคา",
  alternates: localeAlternates("/services/x-ray", "th"),
};

export default function Page() {
  return <XRayPage lang="th" />;
}
