import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import ContactPage from "@/components/pages/ContactPage";

const pageTitle = "ติดต่อเรา";
const pageDescription =
  "ช่องทางติดต่อ KAI RICHY สองสาขาในภูเก็ต: LINE โทรศัพท์ Facebook และแผนที่นำทาง";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/contact", pageSocial("/contact", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <ContactPage lang="th" />;
}
