import Link from "@/components/i18n/LocalLink";
import ProductCard from "@/components/catalog/ProductCard";
import EmptyState from "@/components/catalog/EmptyState";
import ContactCta from "@/components/brand/ContactCta";
import GreekIcon from "@/components/ui/GreekIcon";
import { categoriesEn } from "@/data/en-pages";
import { getCategories, getPriorities, getVisibleProducts, toCardModel } from "@/lib/catalog";
import { comparePriority } from "@/lib/catalog-priority";
import { categoryPages, categoryPageSlugs, type CategoryPageSlug } from "@/lib/category-pages";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";
import { ukSpelling } from "@/lib/uk";

/**
 * Body of /categories/<slug> and /en/categories/<slug>: the published pieces of one category, in the same order as the
 * collection page. Products come from the database; the page reuses the collection page styles (catalog.css).
 */
export default async function CategoryProductsPage({ slug, lang }: { slug: CategoryPageSlug; lang: "th" | "en" }) {
  const en = lang === "en";
  const page = categoryPages[slug];
  const copy = page[lang];
  const categories = await getCategories();
  const priorities = await getPriorities();
  const items = (await getVisibleProducts())
    .map((p, i) => toCardModel(p, categories, i, priorities[p.id]))
    .filter((i) => i.categorySlug === slug)
    .sort(comparePriority)
    .map((i) => (en && i.titleEn ? { ...i, titleEn: ukSpelling(i.titleEn) } : i));
  const nameOf = (s: string) => {
    const c = categories.find((x) => x.slug === s);
    return c ? (en ? ukSpelling(c.nameEn) : c.nameTh) : s;
  };
  const crumbs = en
    ? [{ name: "Home", path: "/en" }, { name: categoriesEn.breadcrumb, path: "/en/categories" }, { name: nameOf(slug), path: `/en/categories/${slug}` }]
    : [{ name: "หน้าแรก", path: "" }, { name: "หมวดหมู่สินค้า", path: "/categories" }, { name: nameOf(slug), path: `/categories/${slug}` }];
  const links = [
    ...categoryPageSlugs.filter((s) => s !== slug).map((s) => ({ href: `/categories/${s}`, label: nameOf(s) })),
    { href: "/products", label: en ? "All products" : "สินค้าทั้งหมด" },
    ...page.guides.map((g) => ({ href: g.href, label: en ? g.en : g.th })),
  ];

  return (
    <div className="lux-ed--products">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(crumbs))} />
      <section className="page-hero lux-ed-cat-hero">
        <div className="container">
          <div className="lux-ed-cat-hero__text">
            <p className="label gold"><GreekIcon name="laurel" size={18} />Collection</p>
            <h1>{copy.h1}</h1>
            <p className="reading lead">{copy.lead}</p>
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
          <nav className="crumbs" aria-label={en ? "Breadcrumb" : "เส้นทาง"}>
            <Link href="/categories">{en ? categoriesEn.breadcrumb : "หมวดหมู่สินค้า"}</Link> <span aria-hidden="true">/</span> <span aria-current="page">{nameOf(slug)}</span>
          </nav>
          <div className="catalog-status">
            <h2 className="catalog-count">{en ? categoriesEn.items(items.length) : `สินค้าในหมวดนี้ ${items.length} รายการ`}</h2>
          </div>
          {items.length > 0 ? (
            <div className="pgrid">
              {items.map((i, idx) => <ProductCard key={i.id} item={i} priority={idx < 4} lang={en ? "en" : undefined} />)}
            </div>
          ) : (
            <EmptyState message={en ? "No products in this category yet" : "ขณะนี้ยังไม่มีสินค้าที่พร้อมแสดงในหมวดหมู่นี้"} />
          )}
          <nav className="lux-ed-cat-links" aria-label={en ? "Related pages" : "หน้าที่เกี่ยวข้อง"}>
            {links.map((l) => <Link key={l.href} className="link-gold" href={l.href}>{l.label}</Link>)}
          </nav>
        </div>
      </section>
      <ContactCta />
    </div>
  );
}
