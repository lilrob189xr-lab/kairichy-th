import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { Suspense } from "react";
import CatalogBrowser from "@/components/catalog/CatalogBrowser";
import { catalogConfig, confirmedTypes, getCategories, getVisibleProducts, toCardModel } from "@/lib/catalog";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";

const pageTitle = "คอลเลกชันเครื่องประดับ";
const pageDescription =
  "ชมคอลเลกชันเครื่องประดับของ KAI RICHY ทองคำ เพชร และอื่น ๆ สอบถามรายละเอียดสินค้าทาง LINE หรือโทรถึงสาขา";

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...(catalogConfig.previewDrafts ? { robots: { index: false, follow: false } } : {}),
  ...pageSocial("/products", { title: pageTitle, description: pageDescription }),
};

export default async function ProductsPage() {
  const categories = await getCategories();
  const items = (await getVisibleProducts()).map((p) => toCardModel(p, categories));
  const types = catalogConfig.showProductTypeFilter
    ? confirmedTypes().map((t) => ({ id: t.id, nameTh: t.nameTh }))
    : null;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="laurel" size={18} />Collection</p>
          <h1><T th="คอลเลกชัน" en="Collection" /></h1>
          <p className="reading lead"><T th="ชมคอลเลกชันเครื่องประดับของ KAI RICHY สอบถามรายละเอียดสินค้าทาง LINE หรือโทรถึงสาขา" en="Browse the KAI RICHY collection. For details on any piece, enquire by LINE or contact a branch." /></p>
          {catalogConfig.previewDrafts && (
            <p className="preview-banner">โหมดตรวจสอบภายใน: แสดงรายการฉบับร่างที่ยังไม่ได้รับการยืนยัน ห้ามเผยแพร่</p>
          )}
        </div>
      </section>
      <section className="section section--white" style={{ paddingTop: "var(--sp-7)" }}>
        <div className="container">
          <Suspense fallback={null}>
            <CatalogBrowser
              items={items}
              categories={categories.map((c) => ({ slug: c.slug, nameTh: c.nameTh, nameEn: c.nameEn }))}
              types={types}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
