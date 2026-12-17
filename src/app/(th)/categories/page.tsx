import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import CategoriesPage from "@/components/pages/CategoriesPage";
import "../../catalog.css";

const pageTitle = "หมวดหมู่สินค้า";
const pageDescription =
  "หมวดหมู่สินค้าของ KAI RICHY: เครื่องประดับเพชร ทองคำ เงิน นาก นาฬิกาหรู และกรอบพระ";

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/categories", pageSocial("/categories", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <CategoriesPage lang="th" />;
}
