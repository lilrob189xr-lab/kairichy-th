import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { T } from "@/components/i18n/LangProvider";
import CategoryCard from "@/components/catalog/CategoryCard";
import { categoryOf, getCategories, getVisibleProducts } from "@/lib/catalog";
import GreekIcon from "@/components/ui/GreekIcon";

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
    <>
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="column" size={18} />Categories</p>
          <h1><T th="หมวดหมู่สินค้า" en="Categories" /></h1>
        </div>
      </section>
      <section className="section section--white" style={{ paddingTop: "var(--sp-7)" }}>
        <div className="container">
          <div className="cgrid cgrid--mixed">
            {categories.map((c) => {
              const inCat = visible.filter((p) => categoryOf(p, categories)?.id === c.id);
              return <CategoryCard key={c.id} category={c} count={inCat.length} cover={inCat[0]?.images[0] ?? null} />;
            })}
          </div>
        </div>
      </section>
    </>
  );
}
