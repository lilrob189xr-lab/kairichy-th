import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { T } from "@/components/i18n/LangProvider";
import CategoryCard from "@/components/catalog/CategoryCard";
import { categoryOf, getCategories, getVisibleProducts } from "@/lib/catalog";
import GreekIcon from "@/components/ui/GreekIcon";
import "../../catalog.css";

const pageTitle = "หมวดหมู่สินค้า";
const pageDescription =
  "หมวดหมู่สินค้าของ KAI RICHY: เครื่องประดับเพชร ทองคำ เงิน นาก นาฬิกาหรู และกรอบพระ";

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial("/categories", { title: pageTitle, description: pageDescription }),
};

export default async function CategoriesPage() {
  const categories = await getCategories();
  const visible = await getVisibleProducts();
  return (
    <div className="lux-ed--categories">
      {/* Hero: the abstract jade image is decorative (thin band on phones) */}
      <section className="page-hero lux-ed-cat-hero lux-ed-cat-hero--cats">
        <div className="container">
          <div className="lux-ed-cat-hero__text">
            <p className="label gold"><GreekIcon name="column" size={18} />Categories</p>
            <h1><T th="หมวดหมู่สินค้า" en="Categories" /></h1>
          </div>
          <figure className="lux-ed-cat-hero__art lux-ed-cat-hero__art--tall" aria-hidden="true">
            <picture>
              <source media="(min-width: 1024px)" srcSet="/images/mood/abstract-900.webp" type="image/webp" />
              <source media="(min-width: 1024px)" srcSet="/images/mood/abstract-900.jpg" />
              <source srcSet="/images/mood/abstract-band-780.webp" type="image/webp" />
              <img src="/images/mood/abstract-band-780.jpg" alt="" width={780} height={240} decoding="async" />
            </picture>
          </figure>
        </div>
      </section>
      <section className="section section--white">
        <div className="container">
          <div className="cgrid cgrid--mixed">
            {categories.map((c, i) => {
              const inCat = visible.filter((p) => categoryOf(p, categories)?.id === c.id);
              return <CategoryCard key={c.id} category={c} count={inCat.length} cover={inCat[0]?.images[0] ?? null} index={i} />;
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
