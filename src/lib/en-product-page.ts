import type { Product } from "@/data/products";
import { isPublishable } from "@/lib/catalog-rows";
import { isEnProductSlug } from "@/lib/en-products";
import { productSeo, type ProductSeo } from "@/lib/product-seo";
import { ukSpelling } from "@/lib/uk";

export interface EnglishProduct {
  /** Owner-confirmed English name (British spelling): the H1 and the name used everywhere on the English page. */
  name: string;
  /** Owner-approved English title and description (WP-1B). The description is also the page's intro paragraph. */
  seo: ProductSeo;
}

/**
 * The English version of a product page, or null when the product stays Thai-only (/en/products/<slug> is a 404).
 * Server-side check of every condition listed in src/lib/en-products.ts; drafts never get an English page.
 */
export function englishProductOf(p: Product): EnglishProduct | null {
  const seo = productSeo[p.slug]?.en;
  if (p.status !== "published" || !isPublishable(p) || !isEnProductSlug(p.slug) || !seo) return null;
  if (!p.confirmed.name || !p.nameEn) return null;
  return { name: ukSpelling(p.nameEn), seo };
}
