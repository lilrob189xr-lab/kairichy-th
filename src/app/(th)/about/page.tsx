import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import AboutPage from "@/components/pages/AboutPage";

const pageTitle = "เรื่องราวของเรา";
const pageDescription =
  "เรื่องราวของ KAI RICHY (ไก่ ริชชี่) กว่า 10 ปีแห่งความไว้วางใจ จากความตั้งใจของคุณไก่ ผู้ก่อตั้ง สู่สองสาขาในภูเก็ต และการสานต่อโดยคุณบี ลูกสาว";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/about", pageSocial("/about", { title: pageTitle, description: pageDescription })),
};

// Page body and copy notes: src/components/pages/AboutPage.tsx (shared with /en/about).
export default function Page() {
  return <AboutPage lang="th" />;
}
