import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import { catalogConfig } from "@/lib/catalog";
import ProductsPage from "@/components/pages/ProductsPage";
import "../../catalog.css";

const pageTitle = "คอลเลกชันจิวเวลรี่และเครื่องประดับหรู ภูเก็ต";
const pageDescription =
  "ชมคอลเลกชันจิวเวลรี่ เพชร ทองคำ และเครื่องประดับหรูของ KAI RICHY ภูเก็ต สอบถามรายละเอียดสินค้าทาง LINE หรือโทรถึงสาขา";

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...(catalogConfig.previewDrafts ? { robots: { index: false, follow: false } } : {}),
  ...withLanguages("/products", pageSocial("/products", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <ProductsPage lang="th" />;
}
