import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import XRayPage from "@/components/pages/XRayPage";

const pageTitle = "ตรวจทองแท้ เช็คทองปลอมด้วย X-Ray ภูเก็ต";
const pageDescription =
  "ตรวจทองแท้ เช็คทองปลอม และตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน ในภูเก็ต 2 สาขา: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/services/x-ray", pageSocial("/services/x-ray", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <XRayPage lang="th" />;
}
