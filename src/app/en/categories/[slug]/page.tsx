import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryProductsPage from "@/components/pages/CategoryProductsPage";
import { catalogConfig } from "@/lib/catalog";
import { categoryPages, categoryPageSlugs, isCategoryPageSlug } from "@/lib/category-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../../catalog.css";

// DRAFT: the English copy in src/lib/category-pages.ts is waiting for owner approval.
export const dynamicParams = false;
// Same data and refresh as /categories/<slug>: rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;
export const generateStaticParams = () => categoryPageSlugs.map((slug) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategoryPageSlug(slug)) return {};
  return {
    ...enMetadata(`/categories/${slug}`, categoryPages[slug].en.seo),
    ...(catalogConfig.previewDrafts ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!isCategoryPageSlug(slug)) notFound();
  return <CategoryProductsPage slug={slug} lang="en" />;
}
