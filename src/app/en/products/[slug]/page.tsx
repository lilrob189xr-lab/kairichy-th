import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetailPage from "@/components/pages/ProductDetailPage";
import { getProductBySlug, getRedirectSlug, getVisibleProducts } from "@/lib/catalog";
import { englishProductOf } from "@/lib/en-product-page";
import { localeAlternates } from "@/lib/i18n-routes";
import { defaultShareImage } from "@/lib/seo";
import "@/components/pages/product-detail.css";

// English product pages (approach "ก", approved by the owner 2026-12-17; no database change). Only products with an
// English page (src/lib/en-products.ts, checked by englishProductOf) are served; every other slug is a 404, drafts included.
// An old slug redirects permanently to the product's current English page. Same ISR refresh as the Thai pages.
export const dynamicParams = true;
export const revalidate = 300;
export const generateStaticParams = async () =>
  (await getVisibleProducts()).filter((p) => englishProductOf(p)).map((p) => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

const load = async (slug: string) => {
  const p = await getProductBySlug(slug);
  const en = p ? englishProductOf(p) : null;
  return p && en ? { p, en } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return {};
  const { p, en } = found;
  const path = `/en/products/${p.slug}`;
  // Share image: the product's main photo (English alt), unless the owner has not confirmed which photo belongs to it.
  const main = p.images[0];
  const image =
    p.verification === "photo-needs-owner-confirmation" || !main
      ? { ...defaultShareImage, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" }
      : { url: main.src, width: main.width, height: main.height, alt: `${en.name}, actual product photograph from KAI RICHY` };
  const title = `${en.seo.title} | KAI RICHY`;
  return {
    title: en.seo.title,
    description: en.seo.description,
    alternates: localeAlternates(`/products/${p.slug}`, "en"),
    openGraph: {
      type: "website", locale: "en_GB", alternateLocale: ["th_TH"], siteName: "KAI RICHY",
      title, description: en.seo.description, url: path, images: [image],
    },
    twitter: { card: "summary_large_image", title, description: en.seo.description, images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const slug = (await params).slug;
  const found = await load(slug);
  if (!found) {
    const to = await getRedirectSlug(slug);
    if (to) {
      const target = await load(to);
      permanentRedirect(target ? `/en/products/${to}` : `/products/${to}`);
    }
    notFound();
  }
  return <ProductDetailPage p={found.p} lang="en" en={found.en} />;
}
