// Turns the public catalog rows of Supabase Project A into the website's
// Product and Category shapes. Pure: no network, no framework, relative type
// imports only, so supabase/scripts/check-site-catalog.mjs can compile and
// test it against src/data.
//
// The rows are what the anon role sees through RLS: published products, the
// public photos of published products, all categories and the slug
// redirects of published products. product_notes is not public, so
// Product.internal is empty here (it is only shown on draft pages, which
// are never read from the database).
import type { Product, ProductImage, Verification } from "../data/products";
import type { Category, CategoryId } from "../data/categories";
import type { ProductTypeId } from "../data/productTypes";
import type { ProductPriority } from "./catalog-priority";

/** Columns the website reads, per table, in REST `select` order. */
export const SITE_COLUMNS = {
  categories: ["id", "slug", "name_th", "name_en", "status", "sort_order"],
  products: [
    "id", "slug", "status", "sort_order", "name", "name_en", "category_id", "product_type", "description",
    "product_code", "price", "attributes", "material", "gold_weight", "diamond_weight", "ring_size", "verification",
    "confirmed_name", "confirmed_category", "confirmed_product_type", "confirmed_description",
    "confirmed_product_code", "confirmed_price", "confirmed_attributes", "updated_at",
  ],
  product_images: [
    "product_id", "asset_id", "sort_order", "is_public", "src", "width", "height", "alt",
    "card_src", "card_width", "card_height", "thumb_src", "thumb_width", "thumb_height", "focus",
  ],
  product_slug_redirects: ["old_slug", "product_id"],
} as const;

/**
 * Priority columns of products (migration 0006). Kept apart from SITE_COLUMNS
 * on purpose: they may not exist in the database yet, so the website asks for
 * them and falls back to SITE_COLUMNS when the database says they are missing
 * (see catalog-db.ts). SITE_COLUMNS is also what the check scripts read.
 */
export const SITE_PRIORITY_COLUMNS = ["luxury_brand", "featured_rank"] as const;

/** REST `order` per table: the same order the website lists things in. */
export const SITE_ORDER = {
  categories: "sort_order.asc",
  products: "sort_order.asc",
  product_images: "product_id.asc,sort_order.asc",
  product_slug_redirects: "old_slug.asc",
} as const;

export type SiteTable = keyof typeof SITE_COLUMNS;

interface CategoryRow { id: string; slug: string; name_th: string; name_en: string; status: string; sort_order: number }
interface ProductRow {
  id: string; slug: string; status: string; sort_order: number; name: string | null; name_en: string | null;
  category_id: string | null; product_type: string | null; description: string | null; product_code: string | null;
  price: number | string | null; attributes: { label: string; value: string }[]; material: string | null;
  gold_weight: string | null; diamond_weight: string | null; ring_size: string | null; verification: string | null;
  confirmed_name: boolean; confirmed_category: boolean; confirmed_product_type: boolean; confirmed_description: boolean;
  confirmed_product_code: boolean; confirmed_price: boolean; confirmed_attributes: boolean;
  updated_at?: string | null;
  /** Migration 0006. Absent from the row when the database does not have the columns yet. */
  luxury_brand?: boolean | null;
  featured_rank?: number | null;
}
interface ImageRow {
  product_id: string; asset_id: string; sort_order: number; is_public: boolean; src: string; width: number;
  height: number; alt: string | null; card_src: string | null; card_width: number | null; card_height: number | null;
  thumb_src: string | null; thumb_width: number | null; thumb_height: number | null; focus: string | null;
}
interface RedirectRow { old_slug: string; product_id: string }

export interface CatalogRows {
  categories: CategoryRow[];
  products: ProductRow[];
  product_images: ImageRow[];
  product_slug_redirects: RedirectRow[];
}

export interface SiteCatalog {
  categories: Category[];
  products: Product[];
  /** old slug -> current slug, for published products only. */
  redirects: Record<string, string>;
  /** product id -> when it was last changed (ISO), for the sitemap. Absent for src/data. */
  updatedAt?: Record<string, string>;
  /** product id -> priority columns. Absent when the database has no priority columns yet (migration 0006). */
  priority?: Record<string, ProductPriority>;
}

/** A product the public site may show (same rule as before the database). */
export const isPublishable = (p: Product) =>
  p.status === "published" && !!p.name && p.confirmed.name && !!p.category && p.confirmed.category && p.images.length > 0;

/** The four specs stored in their own columns, shown first, with their labels. */
const DEDICATED_SPECS: [keyof ProductRow, string][] = [
  ["material", "วัสดุ"], ["gold_weight", "น้ำหนักทอง"], ["diamond_weight", "น้ำหนักเพชร"], ["ring_size", "ไซซ์"],
];

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

/**
 * Builds the site catalog. Throws when the rows cannot be a real catalog (no
 * categories or no products), so a build never publishes an empty shop.
 */
export function rowsToCatalog(rows: CatalogRows): SiteCatalog {
  if (!rows || !Array.isArray(rows.categories) || rows.categories.length === 0) {
    throw new Error("catalog: the database returned no categories");
  }
  if (!Array.isArray(rows.products) || rows.products.length === 0) {
    throw new Error("catalog: the database returned no products");
  }

  const categories: Category[] = [...rows.categories].sort(bySort).map((c) => ({
    id: c.id as CategoryId, slug: c.slug, nameTh: c.name_th, nameEn: c.name_en, status: c.status as Category["status"],
  }));

  const imagesOf = new Map<string, ImageRow[]>();
  for (const im of [...(rows.product_images ?? [])].sort(bySort)) {
    if (!im.is_public) continue;
    const list = imagesOf.get(im.product_id) ?? [];
    list.push(im);
    imagesOf.set(im.product_id, list);
  }

  const products: Product[] = [...rows.products].sort(bySort).map((p) => {
    const images: ProductImage[] = (imagesOf.get(p.id) ?? []).map((i) => {
      const im: ProductImage = { assetId: i.asset_id, src: i.src, alt: i.alt ?? "", width: i.width, height: i.height };
      if (i.card_src !== null) im.card = { src: i.card_src, width: i.card_width as number, height: i.card_height as number };
      if (i.thumb_src !== null) im.thumb = { src: i.thumb_src, width: i.thumb_width as number, height: i.thumb_height as number };
      if (i.focus !== null) im.focus = i.focus;
      return im;
    });
    const out: Product = {
      id: p.id, slug: p.slug, status: p.status as Product["status"],
      internal: { sourceAssetIds: [] },
      name: p.name, category: p.category_id as CategoryId | null, productType: p.product_type as ProductTypeId | null,
      description: p.description, images, productCode: p.product_code,
      price: p.price === null ? null : Number(p.price),
      attributes: [
        ...DEDICATED_SPECS.filter(([col]) => p[col] !== null).map(([col, label]) => ({ label, value: p[col] as string })),
        ...(p.attributes ?? []),
      ],
      confirmed: {
        name: p.confirmed_name, category: p.confirmed_category, productType: p.confirmed_product_type,
        description: p.confirmed_description, productCode: p.confirmed_product_code,
        price: p.confirmed_price, attributes: p.confirmed_attributes,
      },
    };
    // Optional fields: present only when set, as in src/data.
    if (p.name_en !== null) out.nameEn = p.name_en;
    if (p.material !== null) out.material = p.material;
    if (p.diamond_weight !== null) out.diamondWeight = p.diamond_weight;
    if (p.gold_weight !== null) out.goldWeight = p.gold_weight;
    if (p.ring_size !== null) out.ringSize = p.ring_size;
    if (p.verification !== null) out.verification = p.verification as Verification;
    return out;
  });

  const slugOf = new Map(products.map((p) => [p.id, p.slug]));
  const redirects: Record<string, string> = {};
  for (const r of rows.product_slug_redirects ?? []) {
    const to = slugOf.get(r.product_id);
    if (to && r.old_slug !== to) redirects[r.old_slug] = to;
  }

  const updatedAt: Record<string, string> = {};
  for (const p of rows.products) if (p.updated_at) updatedAt[p.id] = p.updated_at;

  // Only products whose row carries luxury_brand (the column exists). Without it the website uses its fallback list.
  const priority: Record<string, ProductPriority> = {};
  for (const p of rows.products) {
    if (p.luxury_brand === undefined) continue;
    priority[p.id] = { luxuryBrand: p.luxury_brand === true, featuredRank: typeof p.featured_rank === "number" ? p.featured_rank : null };
  }

  return { categories, products, redirects, updatedAt, ...(Object.keys(priority).length ? { priority } : {}) };
}
