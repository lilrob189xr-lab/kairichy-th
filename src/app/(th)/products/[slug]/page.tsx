import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetailPage from "@/components/pages/ProductDetailPage";
import { getProductBySlug, getRedirectSlug, getVisibleProducts, titleOf } from "@/lib/catalog";
import { englishProductOf } from "@/lib/en-product-page";
import { withLanguages } from "@/lib/i18n-routes";
import { defaultShareImage, pageSocial } from "@/lib/seo";
import { metaDescription } from "@/lib/meta-description";
import { shareDescriptions } from "@/lib/share-descriptions";
import { productSeo } from "@/lib/product-seo";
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
  const social = pageSocial(`/products/${p.slug}`, { title, description, image: shareImage });
  return {
    title,
    // Products with an English page (src/lib/en-products.ts) also link to it with hreflang; nothing else changes.
    ...(englishProductOf(p) ? withLanguages(`/products/${p.slug}`, social) : social),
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
  return <ProductDetailPage p={p} lang="th" />;
}
