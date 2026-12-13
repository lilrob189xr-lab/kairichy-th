"use client";

// Admin UI data access (Phase 3a). Every call goes through the browser
// Supabase client with the signed-in admin's own session, so RLS decides:
// writes need private.is_admin() (an admin_users row + an aal2 MFA session).
// No service_role, no RPC, no way around RLS.
//
// Edits are guarded against overwriting someone else's change: every UPDATE
// carries the updated_at the editor loaded (optimistic concurrency). If the
// row changed meanwhile, no row matches and nothing is written.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  IMAGE_COLUMNS, PRODUCT_COLUMNS, PRODUCT_COLUMNS_BASE, dbErrorMessage, isMissingPriorityColumn, nextSortOrder, swapPlan,
  type AuditRow, type CategoryRow, type DbError, type HiddenReason, type ImageRow, type ProductRow,
  type ProductValues,
} from "./admin-rules";

export type WriteResult<T> =
  | { ok: true; row: T }
  | { ok: false; kind: "conflict"; message: string; current: T | null }
  | { ok: false; kind: "denied" | "error"; message: string };

const CONFLICT = "ข้อมูลนี้ถูกแก้ไขหรือลบไปแล้วหลังจากที่คุณเปิดไว้ จึงยังไม่ได้บันทึก โหลดข้อมูลล่าสุดแล้วแก้อีกครั้ง";
const DENIED = "ไม่มีสิทธิ์แก้ไข (ต้องเป็น Admin และยืนยัน MFA แล้ว) ฐานข้อมูลปฏิเสธรายการนี้";

const fail = (e: DbError): { ok: false; kind: "denied" | "error"; message: string } => ({
  ok: false, kind: e.code === "42501" ? "denied" : "error", message: dbErrorMessage(e),
});

// Columns the products reads and writes ask for. Starts with the priority columns (migration 0006); loadAll
// drops them for the session when the database says they do not exist yet, so the editor keeps working.
let productColumns = PRODUCT_COLUMNS;

export async function loadAll(sb: SupabaseClient) {
  productColumns = PRODUCT_COLUMNS;
  const readProducts = () => sb.from("products").select(productColumns).order("sort_order");
  const [c, firstTry, i] = await Promise.all([
    sb.from("categories").select("id,slug,name_th,name_en,status,sort_order").order("sort_order"),
    readProducts(),
    sb.from("product_images").select(IMAGE_COLUMNS).order("product_id").order("sort_order"),
  ]);
  let p = firstTry;
  if (p.error && isMissingPriorityColumn(p.error)) {
    productColumns = PRODUCT_COLUMNS_BASE;
    p = await readProducts();
  }
  const err = c.error ?? p.error ?? i.error;
  if (err) throw new Error(dbErrorMessage(err));
  return {
    categories: (c.data ?? []) as unknown as CategoryRow[],
    products: (p.data ?? []) as unknown as ProductRow[],
    images: (i.data ?? []) as unknown as ImageRow[],
  };
}

async function reread<T>(sb: SupabaseClient, table: string, cols: string, id: string | number) {
  const { data } = await sb.from(table).select(cols).eq("id", id).maybeSingle();
  return (data ?? null) as T | null;
}

/**
 * UPDATE one row only if it still has the updated_at we loaded. Zero rows back
 * means either someone changed it (different updated_at: conflict) or RLS
 * refused the write (same updated_at still visible: denied).
 */
async function guardedUpdate<T extends { updated_at: string }>(
  sb: SupabaseClient, table: "products" | "product_images", cols: string,
  id: string | number, loadedAt: string, patch: Record<string, unknown>,
): Promise<WriteResult<T>> {
  const { data, error } = await sb.from(table).update(patch).eq("id", id).eq("updated_at", loadedAt).select(cols);
  if (error) return fail(error);
  if (data && data.length === 1) return { ok: true, row: data[0] as unknown as T };
  const current = await reread<T>(sb, table, cols, id);
  if (current && current.updated_at === loadedAt) return { ok: false, kind: "denied", message: DENIED };
  return { ok: false, kind: "conflict", message: CONFLICT, current };
}

export const saveProduct = (sb: SupabaseClient, row: ProductRow, patch: Partial<ProductValues>) =>
  guardedUpdate<ProductRow>(sb, "products", productColumns, row.id, row.updated_at, patch);

export const setStatus = (sb: SupabaseClient, row: ProductRow, status: "draft" | "published") =>
  guardedUpdate<ProductRow>(sb, "products", productColumns, row.id, row.updated_at, { status });

/** New products are always drafts; id = slug; sort_order after the last product. */
export async function createDraft(
  sb: SupabaseClient, values: ProductValues, all: Pick<ProductRow, "sort_order">[],
): Promise<WriteResult<ProductRow>> {
  const row: Record<string, unknown> = { ...values, id: values.slug, status: "draft", sort_order: nextSortOrder(all) };
  if (productColumns === PRODUCT_COLUMNS_BASE) { delete row.luxury_brand; delete row.featured_rank; }
  const { data, error } = await sb.from("products").insert(row).select(productColumns);
  if (error) return fail(error);
  if (!data || data.length !== 1) return { ok: false, kind: "denied", message: DENIED };
  return { ok: true, row: data[0] as unknown as ProductRow };
}

export const setImageAlt = (sb: SupabaseClient, img: ImageRow, alt: string) =>
  guardedUpdate<ImageRow>(sb, "product_images", IMAGE_COLUMNS, img.id, img.updated_at,
    { alt: alt.trim() === "" ? null : alt.trim() });

export const hideImage = (sb: SupabaseClient, img: ImageRow, reason: HiddenReason) =>
  guardedUpdate<ImageRow>(sb, "product_images", IMAGE_COLUMNS, img.id, img.updated_at,
    { is_public: false, hidden_reason: reason });

export const showImage = (sb: SupabaseClient, img: ImageRow, alt: string) =>
  guardedUpdate<ImageRow>(sb, "product_images", IMAGE_COLUMNS, img.id, img.updated_at,
    { is_public: true, hidden_reason: null, alt: alt.trim() });

/** Swap two photos of one product (three guarded single-row updates, see swapPlan). */
export async function swapImages(sb: SupabaseClient, images: ImageRow[], aId: number, bId: number):
  Promise<WriteResult<null>> {
  const stamp = new Map(images.map((i) => [i.id, i.updated_at]));
  for (const step of swapPlan(images, aId, bId)) {
    const r = await guardedUpdate<ImageRow>(sb, "product_images", IMAGE_COLUMNS, step.id,
      stamp.get(step.id) as string, { sort_order: step.sort_order });
    if (!r.ok) return r.kind === "conflict" ? { ok: false, kind: "conflict", message: r.message, current: null } : r;
    stamp.set(step.id, r.row.updated_at);
  }
  return { ok: true, row: null };
}

/** The audit log of one product and its photos, newest first (read only). */
export async function loadHistory(sb: SupabaseClient, productId: string, imageIds: number[], limit = 50) {
  const cols = "id,occurred_at,actor_id,actor_role,table_name,record_id,action,old_data,new_data";
  const [p, i] = await Promise.all([
    sb.from("audit_log").select(cols).eq("table_name", "products").eq("record_id", productId)
      .order("id", { ascending: false }).limit(limit),
    imageIds.length
      ? sb.from("audit_log").select(cols).eq("table_name", "product_images").in("record_id", imageIds.map(String))
        .order("id", { ascending: false }).limit(limit)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const err = p.error ?? i.error;
  if (err) throw new Error(dbErrorMessage(err));
  return [...((p.data ?? []) as AuditRow[]), ...((i.data ?? []) as AuditRow[])]
    .sort((a, b) => b.id - a.id).slice(0, limit);
}
