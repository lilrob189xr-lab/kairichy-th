import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import { catalogConfig } from "@/lib/catalog";
import ProductsPage from "@/components/pages/ProductsPage";
import "../../catalog.css";

const pageTitle = "คอลเลกชันเครื่องประดับ";
const pageDescription =
  "ชมคอลเลกชันเครื่องประดับของ KAI RICHY ทองคำ เพชร และอื่น ๆ สอบถามรายละเอียดสินค้าทาง LINE หรือโทรถึงสาขา";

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
