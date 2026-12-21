// Admin UI rules (Phase 3a): turn a product row into form values and back,
// check the form against the same constraints as the database (migration
// 0002 checks, 0004 spec rules), and explain database errors in Thai.
//
// The database stays the real gate: RLS (private.is_admin(): admin_users row
// + aal2), the CHECK constraints and the triggers refuse anything wrong even
// if this file has a bug. These checks only give earlier, clearer feedback.
//
// Pure: no network, no React. Tested by supabase/scripts/check-admin-rules.mjs.
import { normalizeSpecs, SpecError, type CleanSpecs } from "./spec-rules";

export const PRODUCT_TYPES = [
  "ring", "necklace", "earrings", "bracelet", "pendant", "set", "watch", "belt", "other",
] as const;
export const VERIFICATIONS = ["owner-confirmed", "photo-needs-owner-confirmation"] as const;
export const HIDDEN_REASONS = ["near-duplicate", "exact-duplicate", "photo-file-missing"] as const;
export type HiddenReason = (typeof HIDDEN_REASONS)[number];

export const HIDDEN_REASON_TH: Record<HiddenReason, string> = {
  "near-duplicate": "ซ้ำกับรูปอื่นเกือบทั้งหมด",
  "exact-duplicate": "ซ้ำกับรูปอื่นทุกจุด",
  "photo-file-missing": "ไม่มีไฟล์รูป",
};

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const PRODUCT_BASE_COLUMNS = [
  "id", "slug", "status", "sort_order", "name", "name_en", "category_id", "product_type", "description",
  "product_code", "price", "attributes", "material", "gold_weight", "diamond_weight", "ring_size", "verification",
  "confirmed_name", "confirmed_category", "confirmed_product_type", "confirmed_description",
  "confirmed_product_code", "confirmed_price", "confirmed_attributes", "created_at", "updated_at",
];

/** Collection priority columns (migration 0006). They may not exist in the database yet. */
export const PRIORITY_COLUMNS = ["luxury_brand", "featured_rank"] as const;

/** Every products column the Admin UI reads (all statuses, through RLS). */
export const PRODUCT_COLUMNS = [...PRODUCT_BASE_COLUMNS, ...PRIORITY_COLUMNS].join(",");

/** The same without the priority columns: used while the database does not have them (migration 0006 not applied). */
export const PRODUCT_COLUMNS_BASE = PRODUCT_BASE_COLUMNS.join(",");

export const IMAGE_COLUMNS = [
  "id", "product_id", "asset_id", "role", "sort_order", "is_public", "hidden_reason", "src", "width", "height",
  "alt", "thumb_src", "card_src", "updated_at",
].join(",");

export interface ProductRow {
  id: string; slug: string; status: "draft" | "published"; sort_order: number;
  name: string | null; name_en: string | null; category_id: string | null; product_type: string | null;
  description: string | null; product_code: string | null; price: number | string | null;
  attributes: { label: string; value: string }[];
  material: string | null; gold_weight: string | null; diamond_weight: string | null; ring_size: string | null;
  verification: string | null;
  confirmed_name: boolean; confirmed_category: boolean; confirmed_product_type: boolean;
  confirmed_description: boolean; confirmed_product_code: boolean; confirmed_price: boolean;
  confirmed_attributes: boolean;
  /** Migration 0006: absent from the row while the database does not have the columns. */
  luxury_brand?: boolean; featured_rank?: number | null;
  created_at: string; updated_at: string;
}

export interface ImageRow {
  id: number; product_id: string; asset_id: string; role: string | null; sort_order: number;
  is_public: boolean; hidden_reason: HiddenReason | null; src: string; width: number; height: number;
  alt: string | null; thumb_src: string | null; card_src: string | null; updated_at: string;
}

export interface CategoryRow { id: string; slug: string; name_th: string; name_en: string; status: string; sort_order: number }

export interface AuditRow {
  id: number; occurred_at: string; actor_id: string | null; actor_role: string | null;
  table_name: string; record_id: string; action: "INSERT" | "UPDATE" | "DELETE";
  old_data: Record<string, unknown> | null; new_data: Record<string, unknown> | null;
}

/** What the editor form holds: text inputs as strings ("" = not set). */
export interface ProductForm {
  slug: string;
  name: string; name_en: string; category_id: string; product_type: string;
  description: string; product_code: string; price: string; verification: string;
  material: string; gold_weight: string; diamond_weight: string; ring_size: string;
  attributes: { label: string; value: string }[];
  confirmed_name: boolean; confirmed_category: boolean; confirmed_product_type: boolean;
  confirmed_description: boolean; confirmed_product_code: boolean; confirmed_price: boolean;
  confirmed_attributes: boolean;
  /** Collection priority: Luxury Brand group, and the order inside its tier ("" = not ranked). */
  luxury_brand: boolean; featured_rank: string;
}

/** The editable columns (never id, status, sort_order or timestamps: those have their own actions). */
export const EDITABLE = [
  "slug", "name", "name_en", "category_id", "product_type", "description", "product_code", "price",
  "verification", "material", "gold_weight", "diamond_weight", "ring_size", "attributes",
  "confirmed_name", "confirmed_category", "confirmed_product_type", "confirmed_description",
  "confirmed_product_code", "confirmed_price", "confirmed_attributes", "luxury_brand", "featured_rank",
] as const;
export type Editable = (typeof EDITABLE)[number];
export type ProductValues = Pick<ProductRow, Editable>;

const s = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export function rowToForm(r: ProductRow): ProductForm {
  return {
    slug: r.slug, name: s(r.name), name_en: s(r.name_en), category_id: s(r.category_id),
    product_type: s(r.product_type), description: s(r.description), product_code: s(r.product_code),
    price: r.price === null ? "" : String(Number(r.price)), verification: s(r.verification),
    material: s(r.material), gold_weight: s(r.gold_weight), diamond_weight: s(r.diamond_weight),
    ring_size: s(r.ring_size), attributes: (r.attributes ?? []).map((a) => ({ label: a.label, value: a.value })),
    confirmed_name: r.confirmed_name, confirmed_category: r.confirmed_category,
    confirmed_product_type: r.confirmed_product_type, confirmed_description: r.confirmed_description,
    confirmed_product_code: r.confirmed_product_code, confirmed_price: r.confirmed_price,
    confirmed_attributes: r.confirmed_attributes,
    luxury_brand: r.luxury_brand ?? false, featured_rank: r.featured_rank == null ? "" : String(r.featured_rank),
  };
}

export const emptyForm = (): ProductForm => ({
  slug: "", name: "", name_en: "", category_id: "", product_type: "", description: "", product_code: "",
  price: "", verification: "", material: "", gold_weight: "", diamond_weight: "", ring_size: "", attributes: [],
  confirmed_name: false, confirmed_category: false, confirmed_product_type: false, confirmed_description: false,
  confirmed_product_code: false, confirmed_price: false, confirmed_attributes: false,
  luxury_brand: false, featured_rank: "",
});

/** Field -> Thai message. "_form" is for problems that are not about one field. */
export type FormErrors = Partial<Record<keyof ProductForm | "_form", string>>;

const orNull = (t: string) => (t.trim() === "" ? null : t.trim());
const PRICE_RE = /^\d{1,12}(\.\d{1,2})?$/; // numeric(14, 2), not negative

/**
 * Checks the form and returns the column values to save (specs cleaned exactly
 * as the 0004 trigger will clean them), or the errors to show.
 */
export function formToValues(f: ProductForm, categories: Pick<CategoryRow, "id">[]):
  { values: ProductValues; errors: null } | { values: null; errors: FormErrors } {
  const e: FormErrors = {};
  const slug = f.slug.trim();
  if (!SLUG_RE.test(slug)) e.slug = "slug ใช้ได้เฉพาะ a-z, 0-9 และขีดกลางคั่นคำ (เช่น gold-ring-01)";

  const name = orNull(f.name), name_en = orNull(f.name_en);
  if ((name || name_en) && !f.confirmed_name) e.confirmed_name = "มีชื่อสินค้าแล้ว ต้องติ๊กยืนยันชื่อ (เจ้าของยืนยันแล้วเท่านั้น)";

  const category_id = orNull(f.category_id);
  if (category_id && !categories.some((c) => c.id === category_id)) e.category_id = "ไม่พบหมวดหมู่นี้";
  if (category_id && !f.confirmed_category) e.confirmed_category = "เลือกหมวดหมู่แล้ว ต้องติ๊กยืนยันหมวดหมู่";

  const product_type = orNull(f.product_type);
  if (product_type && !(PRODUCT_TYPES as readonly string[]).includes(product_type)) e.product_type = "ประเภทไม่ถูกต้อง";
  if (product_type && !f.confirmed_product_type) e.confirmed_product_type = "เลือกประเภทแล้ว ต้องติ๊กยืนยันประเภท";

  // Description keeps its inner line breaks; only empty means "not set".
  const description = f.description.trim() === "" ? null : f.description.trim();
  if (description && !f.confirmed_description) e.confirmed_description = "มีคำอธิบายแล้ว ต้องติ๊กยืนยันคำอธิบาย";

  const verification = orNull(f.verification);
  if (verification && !(VERIFICATIONS as readonly string[]).includes(verification)) e.verification = "สถานะการยืนยันรูปไม่ถูกต้อง";

  const product_code = orNull(f.product_code);
  if (product_code && !f.confirmed_product_code) e.confirmed_product_code = "มีรหัสสินค้าแล้ว ต้องติ๊กยืนยันรหัส";
  if (product_code && verification === "photo-needs-owner-confirmation") {
    e.product_code = "สินค้าที่รูปยังไม่ได้ยืนยัน ต้องไม่มีรหัสสินค้า";
  }

  let price: number | null = null;
  const priceText = f.price.trim().replace(/,/g, "");
  if (priceText !== "") {
    if (!PRICE_RE.test(priceText)) e.price = "ราคาต้องเป็นตัวเลขไม่ติดลบ ทศนิยมไม่เกิน 2 ตำแหน่ง";
    else price = Number(priceText);
    if (!f.confirmed_price) e.confirmed_price = "มีราคาแล้ว ต้องติ๊กยืนยันราคา";
  }

  let featured_rank: number | null = null;
  const rankText = f.featured_rank.trim();
  if (rankText !== "") {
    if (!/^\d{1,5}$/.test(rankText) || Number(rankText) < 1) e.featured_rank = "ลำดับสินค้าแนะนำต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป (เลขน้อยแสดงก่อน)";
    else featured_rank = Number(rankText);
  }

  let specs: CleanSpecs | null = null;
  try {
    specs = normalizeSpecs({
      material: f.material.trim() === "" ? null : f.material,
      gold_weight: f.gold_weight.trim() === "" ? null : f.gold_weight,
      diamond_weight: f.diamond_weight.trim() === "" ? null : f.diamond_weight,
      ring_size: f.ring_size.trim() === "" ? null : f.ring_size,
      attributes: f.attributes,
    });
  } catch (err) {
    if (!(err instanceof SpecError)) throw err;
    e.attributes = specMessage(err.constraint);
  }
  if (specs) {
    const any = specs.material || specs.gold_weight || specs.diamond_weight || specs.ring_size || specs.attributes.length;
    if (any && !f.confirmed_attributes) e.confirmed_attributes = "มีสเปกแล้ว ต้องติ๊กยืนยันสเปก";
  }

  if (Object.keys(e).length || !specs) return { values: null, errors: e };
  return {
    errors: null,
    values: {
      slug, name, name_en, category_id, product_type, description, product_code, price, verification,
      material: specs.material, gold_weight: specs.gold_weight, diamond_weight: specs.diamond_weight,
      ring_size: specs.ring_size, attributes: specs.attributes,
      confirmed_name: f.confirmed_name, confirmed_category: f.confirmed_category,
      confirmed_product_type: f.confirmed_product_type, confirmed_description: f.confirmed_description,
      confirmed_product_code: f.confirmed_product_code, confirmed_price: f.confirmed_price,
      confirmed_attributes: f.confirmed_attributes,
      luxury_brand: f.luxury_brand, featured_rank,
    },
  };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Only the columns that differ from the row (an empty patch means nothing to save). */
export function diffPatch(row: ProductRow, v: ProductValues): Partial<ProductValues> {
  const patch: Partial<ProductValues> = {};
  for (const k of EDITABLE) {
    // A row read without the priority columns (migration 0006 not applied) counts as "not set".
    const before = k === "price" && row.price !== null ? Number(row.price)
      : k === "luxury_brand" ? row.luxury_brand ?? false
      : k === "featured_rank" ? row.featured_rank ?? null
      : row[k];
    if (!same(before, v[k])) (patch as Record<string, unknown>)[k] = v[k];
  }
  return patch;
}

/** True when the form would change the row (used for the unsaved-changes warning). */
export const formIsDirty = (row: ProductRow | null, f: ProductForm) =>
  row === null ? !same(f, emptyForm()) : !same(rowToForm(row), f);

/**
 * Why a product cannot be published (empty = it can). Same rule as the
 * database (name + category, both confirmed) plus the website's rule
 * (isPublishable): at least one public photo, otherwise the page would not show.
 */
export function publishProblems(row: ProductRow, publicImages: number): string[] {
  const p: string[] = [];
  if (!row.name || !row.confirmed_name) p.push("ต้องมีชื่อสินค้าที่ยืนยันแล้ว");
  if (!row.category_id || !row.confirmed_category) p.push("ต้องมีหมวดหมู่ที่ยืนยันแล้ว");
  if (publicImages < 1) p.push("ต้องมีรูปที่แสดงบนเว็บอย่างน้อย 1 รูป (การเพิ่มรูปใหม่ยังไม่เปิดในรอบนี้)");
  return p;
}

/** Can this photo be shown on the website? (null = yes, else the reason in Thai) */
export function showProblem(img: Pick<ImageRow, "alt" | "hidden_reason">, alt: string): string | null {
  if (img.hidden_reason === "photo-file-missing") return "รูปนี้ไม่มีไฟล์ จึงแสดงบนเว็บไม่ได้";
  if (alt.trim() === "") return "ต้องมีคำอธิบายรูป (alt) ก่อนแสดงบนเว็บ";
  return null;
}

/** A photo's alt text: may be empty only while the photo is hidden. */
export function altProblem(img: Pick<ImageRow, "is_public">, alt: string): string | null {
  if (img.is_public && alt.trim() === "") return "รูปที่แสดงบนเว็บต้องมีคำอธิบายรูป (alt)";
  if (alt.trim().length > 300) return "คำอธิบายรูปยาวเกิน 300 ตัวอักษร";
  return null;
}

/**
 * The three single-row updates that swap two photos' places. (product_id,
 * sort_order) is unique and checked row by row, so one photo first moves to a
 * free place above every photo of the product. If a step fails the order is
 * still valid (that photo is simply last) and the editor reloads.
 */
export function swapPlan(images: Pick<ImageRow, "id" | "sort_order">[], aId: number, bId: number) {
  const a = images.find((i) => i.id === aId), b = images.find((i) => i.id === bId);
  if (!a || !b || a.id === b.id) throw new Error("swapPlan: both photos must be in the list");
  const free = Math.max(...images.map((i) => i.sort_order)) + 1;
  return [
    { id: a.id, sort_order: free },
    { id: b.id, sort_order: a.sort_order },
    { id: a.id, sort_order: b.sort_order },
  ];
}

/** The next free sort_order for a new product (sort_order is unique). */
export const nextSortOrder = (rows: Pick<ProductRow, "sort_order">[]) =>
  rows.reduce((m, r) => Math.max(m, r.sort_order), 0) + 1;

/** Fields an audit entry changed (updated_at is always bumped, so it is left out). */
export function changedFields(a: Pick<AuditRow, "action" | "old_data" | "new_data">): string[] {
  if (a.action !== "UPDATE" || !a.old_data || !a.new_data) return [];
  const keys = new Set([...Object.keys(a.old_data), ...Object.keys(a.new_data)]);
  return [...keys].filter((k) => k !== "updated_at" && !same(a.old_data![k], a.new_data![k])).sort();
}

// ---- Database errors in Thai -------------------------------------------------

const CONSTRAINT_TH: Record<string, string> = {
  products_pkey: "มีสินค้ารหัส (id) นี้อยู่แล้ว",
  products_slug_key: "slug นี้ถูกใช้กับสินค้าอื่นแล้ว",
  products_sort_order_key: "ลำดับสินค้าซ้ำ (มีคนเพิ่มสินค้าพร้อมกัน) ลองใหม่อีกครั้ง",
  products_name_confirmed: "มีชื่อสินค้าแล้ว ต้องติ๊กยืนยันชื่อ",
  products_name_en_confirmed: "มีชื่อภาษาอังกฤษแล้ว ต้องติ๊กยืนยันชื่อ",
  products_category_confirmed: "เลือกหมวดหมู่แล้ว ต้องติ๊กยืนยันหมวดหมู่",
  products_product_type_confirmed: "เลือกประเภทแล้ว ต้องติ๊กยืนยันประเภท",
  products_description_confirmed: "มีคำอธิบายแล้ว ต้องติ๊กยืนยันคำอธิบาย",
  products_product_code_confirmed: "มีรหัสสินค้าแล้ว ต้องติ๊กยืนยันรหัส",
  products_price_confirmed: "มีราคาแล้ว ต้องติ๊กยืนยันราคา",
  products_price_check: "ราคาต้องไม่ติดลบ",
  products_featured_rank_check: "ลำดับสินค้าแนะนำต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป",
  products_attributes_confirmed: "มีสเปกแล้ว ต้องติ๊กยืนยันสเปก",
  products_details_confirmed: "มีสเปกแล้ว ต้องติ๊กยืนยันสเปก",
  products_unverified_photo_has_no_code: "สินค้าที่รูปยังไม่ได้ยืนยัน ต้องไม่มีรหัสสินค้า",
  products_published_needs_name_and_category: "เผยแพร่ได้เมื่อมีชื่อและหมวดหมู่ที่ยืนยันแล้วเท่านั้น",
  products_slug_check: "slug ใช้ได้เฉพาะ a-z, 0-9 และขีดกลางคั่นคำ",
  products_id_check: "รหัส (id) ใช้ได้เฉพาะ a-z, 0-9 และขีดกลางคั่นคำ",
  product_images_order_once: "ลำดับรูปชนกัน (อาจมีคนแก้พร้อมกัน) โหลดใหม่แล้วลองอีกครั้ง",
  product_images_public_has_alt: "รูปที่แสดงบนเว็บต้องมีคำอธิบายรูป (alt)",
  product_images_hidden_has_reason: "รูปที่ซ่อนต้องมีเหตุผล",
  product_images_sort_order_check: "ลำดับรูปต้องไม่ติดลบ",
};

export function specMessage(c: string): string {
  switch (c) {
    case "products_spec_blank": return "สเปกต้องไม่ว่าง (ลบแถวที่ไม่ใช้ออก)";
    case "products_spec_too_long": return "สเปกยาวเกินไป (ชื่อสเปกไม่เกิน 40 ตัวอักษร ค่าไม่เกิน 120 ตัวอักษร)";
    case "products_attributes_too_many": return "สเปกเพิ่มเติมได้ไม่เกิน 20 รายการ";
    case "products_attributes_item_shape": return "รูปแบบสเปกไม่ถูกต้อง";
    case "products_attributes_dedicated_label":
      return "วัสดุ น้ำหนักทอง น้ำหนักเพชร และไซซ์ มีช่องของตัวเองแล้ว ห้ามใส่ซ้ำในสเปกเพิ่มเติม";
    case "products_attributes_duplicate_label": return "ชื่อสเปกซ้ำกัน";
    default: return "สเปกไม่ถูกต้อง";
  }
}

/** The database refused because the priority columns do not exist (migration 0006 not applied). */
export function isMissingPriorityColumn(err: DbError): boolean {
  const text = `${err.message ?? ""} ${err.details ?? ""}`;
  return /luxury_brand|featured_rank/.test(text) && (err.code === "42703" || err.code === "PGRST204" || /does not exist|schema cache/.test(text));
}

export interface DbError { code?: string; message?: string; details?: string | null; hint?: string | null }

/** A PostgREST / Postgres error as one Thai sentence (the original is kept for support). */
export function dbErrorMessage(err: DbError): string {
  const text = `${err.message ?? ""} ${err.details ?? ""}`;
  const spec = text.match(/\b(products_(?:spec_blank|spec_too_long|attributes_[a-z_]+))\b/);
  if (spec) return specMessage(spec[1]);
  if (/is an old URL of product/.test(text)) return "slug นี้เคยเป็น URL เก่าของสินค้าอื่น ใช้ซ้ำไม่ได้";
  const named = text.match(/constraint "([a-z0-9_]+)"/);
  if (named && CONSTRAINT_TH[named[1]]) return CONSTRAINT_TH[named[1]];
  switch (err.code) {
    case "42501": return "ไม่มีสิทธิ์ทำรายการนี้ (ต้องเป็น Admin และยืนยัน MFA แล้ว)";
    case "PGRST301": case "PGRST303": return "การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่";
    case "23505": return "ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว";
    case "23514": return "ข้อมูลไม่ผ่านกฎของฐานข้อมูล";
    case "23503": return "อ้างถึงข้อมูลที่ไม่มีอยู่ (เช่น หมวดหมู่)";
    case "22P02": case "22003": return "รูปแบบตัวเลขไม่ถูกต้อง";
  }
  return "บันทึกไม่สำเร็จ";
}
