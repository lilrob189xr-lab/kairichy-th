import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import PrivacyPage from "@/components/pages/PrivacyPage";

const pageTitle = "นโยบายความเป็นส่วนตัว";
const pageDescription =
  "นโยบายความเป็นส่วนตัวของ KAI RICHY ตาม PDPA การเก็บ ใช้ และคุ้มครองข้อมูลส่วนบุคคล คุกกี้ สิทธิของเจ้าของข้อมูล และช่องทางติดต่อ";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/privacy", pageSocial("/privacy", { title: pageTitle, description: pageDescription })),
};

// Page body: src/components/pages/PrivacyPage.tsx (shared with /en/privacy).
export default function Page() {
  return <PrivacyPage lang="th" />;
}
