import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryProductsPage from "@/components/pages/CategoryProductsPage";
import { catalogConfig } from "@/lib/catalog";
import { categoryPages, categoryPageSlugs, isCategoryPageSlug } from "@/lib/category-pages";
import { withLanguages } from "@/lib/i18n-routes";
import { pageSocial } from "@/lib/seo";
import "../../../catalog.css";

// Only the categories in src/lib/category-pages.ts have a page; any other slug is a 404.
export const dynamicParams = false;
// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;
export const generateStaticParams = () => categoryPageSlugs.map((slug) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategoryPageSlug(slug)) return {};
  const { title, description } = categoryPages[slug].th;
  const path = `/categories/${slug}`;
  return {
    title,
    description,
    ...(catalogConfig.previewDrafts ? { robots: { index: false, follow: false } } : {}),
    ...withLanguages(path, pageSocial(path, { title, description })),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!isCategoryPageSlug(slug)) notFound();
  return <CategoryProductsPage slug={slug} lang="th" />;
}
