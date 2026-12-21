import CategoryCard from "@/components/catalog/CategoryCard";
import { categoryOf, getCategories, getVisibleProducts } from "@/lib/catalog";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";
import { categoriesEn } from "@/data/en-pages";
import { ukSpelling } from "@/lib/uk";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";

/**
 * Body of /categories (Thai) and /en/categories (English, owner-approved copy in src/data/en-pages.ts).
 * Thai markup is unchanged from the former app/(th)/categories/page.tsx. Counts and cover photos come from the database.
 * English cards: the photo alt uses the cover product's owner-confirmed English name, otherwise the category name.
 */
export default async function CategoriesPage({ lang }: { lang: "th" | "en" }) {
  const en = lang === "en";
  const categories = await getCategories();
  const visible = await getVisibleProducts();
  return (
    <div className="lux-ed--categories">
      {en && (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd([
          { name: "Home", path: "/en" }, { name: categoriesEn.breadcrumb, path: "/en/categories" },
        ]))} />
      )}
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
              const cover = inCat[0]?.images[0] ?? null;
              if (!en) return <CategoryCard key={c.id} category={c} count={inCat.length} cover={cover} index={i} />;
              const first = inCat[0];
              const name = first && first.confirmed.name && first.nameEn ? first.nameEn : null;
              const coverAlt = name ? categoriesEn.coverAltNamed(name) : categoriesEn.coverAlt(ukSpelling(c.nameEn));
              return <CategoryCard key={c.id} lang="en" category={c} count={inCat.length} cover={cover} index={i} coverAlt={coverAlt} />;
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
