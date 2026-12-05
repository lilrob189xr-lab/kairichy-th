import { products as sourceProducts, type Product, type ProductImage } from "@/data/products";
import { categories as sourceCategories, type Category } from "@/data/categories";
import { productTypes } from "@/data/productTypes";
// The publish rule lives with the database mapper so both use the same rule.
import { isPublishable, type SiteCatalog } from "./catalog-rows";
import { loadSiteCatalog } from "./catalog-db";

export const catalogConfig = {
  /** Draft intake records are visible only when NEXT_PUBLIC_CATALOG_PREVIEW=1 (internal review). */
  previewDrafts: process.env.NEXT_PUBLIC_CATALOG_PREVIEW === "1",
  /** Jewelry types are preliminary. Flip to true only after the owner confirms them. */
  showProductTypeFilter: false,
} as const;

/**
 * Where the catalog comes from. The public site reads Supabase Project A
 * (published products only, through RLS) and fails loudly if it cannot. The
 * internal draft preview keeps reading src/data, because drafts and their
 * internal notes are never public in the database.
 */
const loadCatalog = (): Promise<SiteCatalog> =>
  catalogConfig.previewDrafts
    ? Promise.resolve({ categories: sourceCategories, products: sourceProducts, redirects: {} })
    : loadSiteCatalog();

export const getCategories = async (): Promise<Category[]> => (await loadCatalog()).categories;

export const getVisibleProducts = async (): Promise<Product[]> =>
  (await loadCatalog()).products.filter((p) => isPublishable(p) || (catalogConfig.previewDrafts && p.status === "draft"));

export const getProductBySlug = async (slug: string) => (await getVisibleProducts()).find((p) => p.slug === slug);

/** The current slug for an old one (product renamed), if any. */
export const getRedirectSlug = async (slug: string): Promise<string | undefined> => (await loadCatalog()).redirects[slug];

/** When a product was last changed in the database (ISO), if known. */
export const getUpdatedAt = async (): Promise<Record<string, string>> => (await loadCatalog()).updatedAt ?? {};

export const categoryOf = (p: Product, categories: Category[]): Category | undefined =>
  p.confirmed.category && p.category ? categories.find((c) => c.id === p.category) : undefined;

export const titleOf = (p: Product) => (p.confirmed.name && p.name ? p.name : `รายการรอตรวจสอบ ${p.id.replace("draft-", "#").toUpperCase()}`);

/** Serializable shape handed to client components. Only confirmed values are included. */
export interface CardModel {
  id: string;
  slug: string;
  title: string;
  /** Owner-confirmed English name, if any (shown when reading in English). */
  titleEn: string | null;
  isDraft: boolean;
  categorySlug: string | null;
  categoryTh: string | null;
  categoryEn: string | null;
  categoryOrder: number;
  typeId: string | null;
  image: ProductImage | null;
  searchText: string;
}

export const toCardModel = (p: Product, categories: Category[]): CardModel => {
  const cat = categoryOf(p, categories);
  const title = titleOf(p);
  return {
    id: p.id,
    slug: p.slug,
    title,
    titleEn: p.confirmed.name && p.nameEn ? p.nameEn : null,
    isDraft: p.status === "draft",
    categorySlug: cat?.slug ?? null,
    categoryTh: cat?.nameTh ?? null,
    categoryEn: cat?.nameEn ?? null,
    categoryOrder: cat ? categories.indexOf(cat) : 99,
    typeId: p.confirmed.productType ? p.productType : null,
    image: p.images[0] ?? null,
    searchText: [title, p.confirmed.name ? p.nameEn : "", cat?.nameTh, cat?.nameEn, p.confirmed.productCode ? p.productCode : ""].join(" ").toLowerCase(),
  };
};

export const confirmedTypes = () => productTypes.filter((t) => t.status === "confirmed");
