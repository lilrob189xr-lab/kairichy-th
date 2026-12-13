import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import CatalogBrowser from "@/components/catalog/CatalogBrowser";
import { catalogConfig, confirmedTypes, getCategories, getPriorities, getVisibleProducts, toCardModel } from "@/lib/catalog";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";
import ContactCta from "@/components/brand/ContactCta";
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
  ...pageSocial("/products", { title: pageTitle, description: pageDescription }),
};

export default async function ProductsPage() {
  const categories = await getCategories();
  const priorities = await getPriorities();
  // The index is the database order (sort_order): the last tie-break of the priority sort.
  const items = (await getVisibleProducts()).map((p, i) => toCardModel(p, categories, i, priorities[p.id]));
  const types = catalogConfig.showProductTypeFilter
    ? confirmedTypes().map((t) => ({ id: t.id, nameTh: t.nameTh }))
    : null;

  return (
    <div className="lux-ed--products">
      {/* Hero: editorial split; the silk image is decorative (thin band on phones) */}
      <section className="page-hero lux-ed-cat-hero">
        <div className="container">
          <div className="lux-ed-cat-hero__text">
          <p className="label gold"><GreekIcon name="laurel" size={18} />Collection</p>
          <h1><T th="คอลเลกชัน" en="Collection" /></h1>
          <p className="reading lead"><T th="ชมคอลเลกชันเครื่องประดับของ KAI RICHY สอบถามรายละเอียดสินค้าทาง LINE หรือโทรถึงสาขา" en="Browse the KAI RICHY collection. For details on any piece, enquire by LINE or contact a branch." /></p>
          {catalogConfig.previewDrafts && (
            <p className="preview-banner">โหมดตรวจสอบภายใน: แสดงรายการฉบับร่างที่ยังไม่ได้รับการยืนยัน ห้ามเผยแพร่</p>
          )}
          </div>
          <figure className="lux-ed-cat-hero__art" aria-hidden="true">
            <picture>
              <source media="(min-width: 1024px)" srcSet="/images/mood/silk-1600.webp" type="image/webp" />
              <source media="(min-width: 1024px)" srcSet="/images/mood/silk-1600.jpg" />
              <source srcSet="/images/mood/silk-band-780.webp" type="image/webp" />
              <img src="/images/mood/silk-band-780.jpg" alt="" width={780} height={240} decoding="async" />
            </picture>
          </figure>
        </div>
      </section>
      <section className="section section--white">
        <div className="container">
          <CatalogBrowser
            items={items}
            categories={categories.map((c) => ({ slug: c.slug, nameTh: c.nameTh, nameEn: c.nameEn }))}
            types={types}
          />
        </div>
      </section>
      {/* Closing band: the site's existing contact copy and buttons beside a decorative still life */}
      <ContactCta
        className="lux-ed-pr-close"
        art={
          <figure className="lux-ed-pr-close__art" aria-hidden="true">
            <picture>
              <source srcSet="/images/mood/gift-1200.webp 1200w, /images/mood/gift-720.webp 720w" sizes="(min-width: 1024px) 40vw, 90vw" type="image/webp" />
              <img src="/images/mood/gift-720.jpg" srcSet="/images/mood/gift-1200.jpg 1200w, /images/mood/gift-720.jpg 720w" sizes="(min-width: 1024px) 40vw, 90vw" alt="" width={1200} height={900} decoding="async" loading="lazy" />
            </picture>
          </figure>
        }
      />
    </div>
  );
}
