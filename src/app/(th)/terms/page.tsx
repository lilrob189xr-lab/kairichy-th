import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import TermsPage from "@/components/pages/TermsPage";

const pageTitle = "ข้อกำหนดการใช้งาน";
const pageDescription =
  "ข้อกำหนดการใช้งานเว็บไซต์ kairichy.com รวมถึงการใช้ฟีเจอร์และเนื้อหาของ Google Maps และรีวิวจาก Google";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/terms", pageSocial("/terms", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <TermsPage lang="th" />;
}
