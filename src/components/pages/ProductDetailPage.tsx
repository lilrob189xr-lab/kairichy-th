import { Fragment } from "react";
import Link from "next/link";
import InquiryActions from "@/components/catalog/InquiryActions";
import ProductGallery from "@/components/catalog/ProductGallery";
import ProductNav from "@/components/catalog/ProductNav";
import { T } from "@/components/i18n/LangProvider";
import { ukSpelling } from "@/lib/uk";
import { catalogConfig, categoryOf, getCategories, getVisibleProducts, titleOf } from "@/lib/catalog";
import { englishProductOf, type EnglishProduct } from "@/lib/en-product-page";
import { productTypes } from "@/data/productTypes";
import type { Product } from "@/data/products";
import { siteUrl } from "@/lib/site";
import { breadcrumbLd, jsonLd, productLd } from "@/lib/jsonld";

/**
 * Product detail page body. `lang="th"`: the Thai page, markup unchanged from the former app/(th)/products/[slug]/page.tsx.
 * `lang="en"`: the English page (/en/products/<slug>), approach "ก" approved by the owner 2026-12-17 (no database change):
 * English name, the owner-approved English description from product-seo.ts as the intro, and only the spec rows that
 * have an English wording below. The Thai specs are not shown in English. The page CSS (product-detail.css) is imported
 * by each route file so the Thai stylesheet order stays the same. All English copy on this page is owner-approved (2026-12-17).
 */

/**
 * Spec rows shown on English pages: a Thai row is shown only when its label and value are exactly these
 * (the same wording on every product today). Any other row stays Thai-only.
 * English labels and values approved by the owner 2026-12-17 (E-01 to E-04).
 */
const EN_SPECS: { th: { label: string; value: string }; en: { label: string; value: string } }[] = [
  {
    th: { label: "ความแท้", value: "สินค้าแท้ คัดสรรและตรวจสอบโดย KAI RICHY" },
    en: { label: "Authenticity", value: "Authentic, selected and inspected by KAI RICHY" },
  },
  {
    th: { label: "บริการหลังการขาย", value: "ดูแลและให้คำปรึกษาโดย KAI RICHY สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD สาขาตลาดท้ายรถนาคา" },
    en: { label: "After-sales service", value: "Care and advice at KAI RICHY, Central Phuket Floresta, and RICHY GOLD, Naka Market" },
  },
];

const enSpecsOf = (p: Product) =>
  p.confirmed.attributes
    ? EN_SPECS.filter((s) => p.attributes.some((a) => a.label.trim() === s.th.label && a.value.trim() === s.th.value)).map((s) => s.en)
    : [];

/** Gallery photos with English alt text (the stored alt text is Thai). English alt wording approved by the owner 2026-12-17 (E-07, E-08). */
const withEnglishAlt = (p: Product, name: string) =>
  p.images.map((im, k, all) => ({
    ...im,
    alt: all.length > 1 ? `${name}, actual product photograph ${k + 1} of ${all.length} from KAI RICHY` : `${name}, actual product photograph from KAI RICHY`,
  }));

export default async function ProductDetailPage({ p, lang, en }: { p: Product; lang: "th" | "en"; en?: EnglishProduct }) {
  if (lang === "en") return <EnglishBody p={p} en={en!} />;
  const cat = categoryOf(p, await getCategories());
  const isDraft = p.status === "draft";
  const all = await getVisibleProducts();
  const at = all.findIndex((x) => x.id === p.id);
  const target = (x?: typeof p) => (x ? { slug: x.slug, title: titleOf(x) } : undefined);
  const crumbs = breadcrumbLd([
    { name: "หน้าแรก", path: "" },
    { name: "สินค้าและเครื่องประดับ", path: "/products" },
    ...(cat ? [{ name: cat.nameTh, path: `/products?category=${cat.slug}` }] : []),
    { name: titleOf(p), path: `/products/${p.slug}` },
  ]);

  // Product structured data: only what this page shows (same conditions as the visible description, specs and price).
  // Photos are left out while the owner has not confirmed which photo belongs to the product (same rule as the share image).
  const product = productLd({
    slug: p.slug,
    title: titleOf(p),
    description: p.confirmed.description && p.description ? p.description : null,
    imagePaths: p.verification === "photo-needs-owner-confirmation" ? [] : p.images.map((im) => im.src),
    attributes: p.confirmed.attributes ? p.attributes : [],
    price: p.confirmed.price && p.price !== null ? p.price : null,
  });

  return (
    <section className="section section--white lux-ed--pdetail" style={{ paddingTop: "var(--sp-7)" }}>
      <div className="container">
        {!isDraft && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(crumbs)} />}
        {!isDraft && product && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(product)} />}
        <nav className="crumbs" aria-label="เส้นทาง">
          <Link href="/products"><T th="สินค้าและเครื่องประดับ" en="Collection" /></Link>
          {cat && <> <span aria-hidden="true">/</span> <Link href={`/products?category=${cat.slug}`}><T th={cat.nameTh} en={ukSpelling(cat.nameEn)} /></Link></>}
        </nav>

        <div className="pdetail">
          <div className="pdetail__gallery">
            <ProductGallery images={p.images} />
          </div>

          <div className="pdetail__info">
            {cat && <p className="label gold"><span className="label-th">{cat.nameTh}</span> · <span className="en">{ukSpelling(cat.nameEn)}</span></p>}
            <h1>{titleOf(p)}</h1>
            {p.confirmed.name && p.nameEn && <p className="label en">{ukSpelling(p.nameEn)}</p>}

            {p.confirmed.description && p.description && <p>{p.description}</p>}

            {(p.confirmed.productCode && p.productCode) || (p.confirmed.price && p.price !== null) || (p.confirmed.attributes && p.attributes.length > 0) ? (
              <dl className="specs">
                {p.confirmed.productCode && p.productCode && (<Fragment><dt><T th="รหัสสินค้า" en="Product code" /></dt><dd>{p.productCode}</dd></Fragment>)}
                {p.confirmed.price && p.price !== null && (<Fragment><dt><T th="ราคา" en="Price" /></dt><dd>{p.price.toLocaleString("th-TH")} <T th="บาท" en="THB" /></dd></Fragment>)}
                {p.confirmed.attributes && p.attributes.map((a) => (<Fragment key={a.label}><dt>{a.label}</dt><dd>{a.value}</dd></Fragment>))}
              </dl>
            ) : null}

            {!isDraft && (
              <>
                <hr className="rule-gold" />
                {/* Owner-confirmed (2026-12-05): every piece is genuine; most are pre-owned. Condition per piece is asked on LINE. */}
                <p className="pdetail__assure"><T th="สินค้าแท้ทุกชิ้น คัดสรรและตรวจสอบโดย KAI RICHY สินค้าส่วนใหญ่เป็นสินค้ามือสอง สอบถามสภาพของแต่ละชิ้นได้ทาง LINE" en="Every piece is authentic, selected and inspected by KAI RICHY. Most pieces are pre-owned; ask us on LINE about the condition of each piece." /></p>
                <p><T th="สนใจสินค้าชิ้นนี้ สอบถามรายละเอียดได้ที่สาขา" en="Interested in this piece? Ask for details at either branch." /></p>
                <InquiryActions product={{ name: titleOf(p), url: `${siteUrl}/products/${p.slug}` }} />
              </>
            )}

            {isDraft && catalogConfig.previewDrafts && (
              <aside className="draft-note">
                <strong>ข้อมูลภายใน (ไม่เผยแพร่)</strong>
                <p>สถานะ: ฉบับร่าง รอเจ้าของร้านยืนยันชื่อ หมวดหมู่ และรายละเอียด</p>
                <p>ไฟล์ภาพต้นทาง: {p.internal.sourceAssetIds.join(", ")}</p>
                {p.internal.suggestedCategory && <p>หมวดที่เสนอ (ยังไม่ยืนยัน): {p.internal.suggestedCategory}</p>}
                {p.internal.suggestedTypes && (
                  <p>ประเภทที่เสนอ (ยังไม่ยืนยัน): {p.internal.suggestedTypes.map((t) => productTypes.find((x) => x.id === t)?.nameTh).join(", ")}</p>
                )}
                {p.internal.photoShowsMultipleItems && <p>ภาพนี้มีหลายชิ้น อาจต้องแยกเป็นหลายรายการ</p>}
                {p.internal.note && <p>หมายเหตุ: {p.internal.note}</p>}
              </aside>
            )}
          </div>
        </div>
        <ProductNav prev={target(all[at - 1])} next={target(all[at + 1])} backHref={cat ? `/products?category=${cat.slug}` : "/products"} />
      </div>
    </section>
  );
}

/** English product page body. Only published products with an English page reach here (see englishProductOf). */
async function EnglishBody({ p, en }: { p: Product; en: EnglishProduct }) {
  const cat = categoryOf(p, await getCategories());
  const catName = cat ? ukSpelling(cat.nameEn) : null;
  const path = `/en/products/${p.slug}`;
  // Previous / next: the neighbouring pieces that also have an English page, in the same order as the Thai pages.
  const all = (await getVisibleProducts()).filter((x) => x.id === p.id || englishProductOf(x));
  const at = all.findIndex((x) => x.id === p.id);
  const target = (x?: Product) => (x ? { slug: x.slug, title: englishProductOf(x)!.name } : undefined);
  const price = p.confirmed.price && p.price !== null ? p.price : null;
  const specs = enSpecsOf(p);
  const crumbs = breadcrumbLd([
    { name: "Home", path: "/en" },
    { name: "Collection", path: "/en/products" },
    ...(cat && catName ? [{ name: catName, path: `/en/products?category=${cat.slug}` }] : []),
    { name: en.name, path },
  ]);
  // Same rules as the Thai page: only what this page shows. The English page shows no Thai specs, so no brand.
  const product = productLd({
    slug: p.slug,
    path,
    title: en.name,
    description: en.seo.description,
    imagePaths: p.verification === "photo-needs-owner-confirmation" ? [] : p.images.map((im) => im.src),
    attributes: [],
    price,
  });

  return (
    <section className="section section--white lux-ed--pdetail" style={{ paddingTop: "var(--sp-7)" }}>
      <div className="container">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(crumbs)} />
        {product && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(product)} />}
        {/* aria-label "Breadcrumb": approved by the owner 2026-12-17 (E-10) */}
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/en/products">Collection</Link>
          {cat && catName && <> <span aria-hidden="true">/</span> <Link href={`/en/products?category=${cat.slug}`}>{catName}</Link></>}
        </nav>

        <div className="pdetail">
          <div className="pdetail__gallery">
            <ProductGallery images={withEnglishAlt(p, en.name)} />
          </div>

          <div className="pdetail__info">
            {catName && <p className="label gold"><span className="en">{catName}</span></p>}
            <h1>{en.name}</h1>

            {/* Owner-approved English description (product-seo.ts, WP-1B), used as the intro (approved 2026-12-17). */}
            <p>{en.seo.description}</p>

            {price !== null || specs.length > 0 ? (
              <dl className="specs">
                {price !== null && (<Fragment><dt>Price</dt><dd>{price.toLocaleString("en-GB")} THB</dd></Fragment>)}
                {specs.map((s) => (<Fragment key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></Fragment>))}
              </dl>
            ) : null}

            <hr className="rule-gold" />
            <p className="pdetail__assure">Every piece is authentic, selected and inspected by KAI RICHY. Most pieces are pre-owned; ask us on LINE about the condition of each piece.</p>
            {/* Approved by the owner 2026-12-17 (E-06), including "ask us on LINE for its full specifications". */}
            <p>Interested in this piece? Ask us on LINE for its full specifications, or ask for details at either branch.</p>
            <InquiryActions product={{ name: en.name, url: `${siteUrl}${path}` }} />
          </div>
        </div>
        <ProductNav lang="en" prev={target(all[at - 1])} next={target(all[at + 1])} backHref={cat ? `/en/products?category=${cat.slug}` : "/en/products"} />
      </div>
    </section>
  );
}
