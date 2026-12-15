import type { Metadata } from "next";
import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import InquiryActions from "@/components/catalog/InquiryActions";
import ProductGallery from "@/components/catalog/ProductGallery";
import ProductNav from "@/components/catalog/ProductNav";
import { T } from "@/components/i18n/LangProvider";
import { ukSpelling } from "@/lib/uk";
import { catalogConfig, categoryOf, getCategories, getProductBySlug, getRedirectSlug, getVisibleProducts, titleOf } from "@/lib/catalog";
import { productTypes } from "@/data/productTypes";
import { defaultShareImage, pageSocial } from "@/lib/seo";
import { metaDescription } from "@/lib/meta-description";
import { shareDescriptions } from "@/lib/share-descriptions";
import { productSeo } from "@/lib/product-seo";
import { siteUrl } from "@/lib/site";
import { breadcrumbLd, jsonLd, productLd } from "@/lib/jsonld";
import "@/components/pages/product-detail.css";

// Published products are built ahead; a product published later is built on its first visit.
// An old slug (product renamed) redirects permanently; anything else is a 404.
export const dynamicParams = true;
// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;
export const generateStaticParams = async () => (await getVisibleProducts()).map((p) => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  // Share image: the product's main photo, unless the owner has not yet confirmed which photo belongs to it.
  const main = p.images[0];
  const shareImage =
    p.verification === "photo-needs-owner-confirmation" || !main
      ? defaultShareImage
      : { url: main.src, width: main.width, height: main.height, alt: main.alt };
  // Owner-approved search title and description (WP-1B) when the product has one; otherwise the previous behaviour.
  const seo = productSeo[p.slug]?.th;
  const title = seo?.title ?? titleOf(p);
  const description = seo?.description ?? metaDescription(p.confirmed.description && p.description ? p.description : shareDescriptions[p.slug]);
  return {
    title,
    ...pageSocial(`/products/${p.slug}`, { title, description, image: shareImage }),
    ...(p.status === "draft" ? { robots: { index: false, follow: false } } : {}),
    ...(description ? { description } : {}),
  };
}

export default async function ProductPage({ params }: Props) {
  const slug = (await params).slug;
  const p = await getProductBySlug(slug);
  if (!p) {
    const to = await getRedirectSlug(slug);
    if (to) permanentRedirect(`/products/${to}`);
    notFound();
  }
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
        {!isDraft && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(product)} />}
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
