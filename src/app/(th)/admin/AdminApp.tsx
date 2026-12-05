"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { loadAll } from "@/lib/admin-catalog";
import type { CategoryRow, ImageRow, ProductRow } from "@/lib/admin-rules";
import ProductEditor from "./ProductEditor";
import { INK, box, field } from "./ui";

// Product list with search and filters, plus the editor. Rights are enforced
// by the database (RLS + private.is_admin()); this screen only shows what the
// signed-in session may read and reports what the database refuses.

type Data = { categories: CategoryRow[]; products: ProductRow[]; images: ImageRow[] };
type Selection = { mode: "edit"; id: string } | { mode: "new" } | null;

const LEAVE = "มีการแก้ไขที่ยังไม่ได้บันทึก ต้องการทิ้งการแก้ไขนี้หรือไม่";

export default function AdminApp({ userId }: { userId: string }) {
  const sb = supabaseBrowser();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | "draft" | "published">("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<Selection>(null);
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    try {
      setError(null);
      setData(await loadAll(sb));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [sb]);

  useEffect(() => { reload(); }, [reload]);

  // Warn before closing or reloading the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const select = (next: Selection) => {
    if (dirty && !window.confirm(LEAVE)) return;
    setDirty(false);
    setSelected(next);
  };

  const catName = useMemo(() => new Map((data?.categories ?? []).map((c) => [c.id, c.name_th])), [data]);
  const publicCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of data?.images ?? []) if (i.is_public) m.set(i.product_id, (m.get(i.product_id) ?? 0) + 1);
    return m;
  }, [data]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.products ?? []).filter((p) =>
      (!status || p.status === status) &&
      (!category || (category === "-" ? !p.category_id : p.category_id === category)) &&
      (!q || [p.id, p.slug, p.name, p.name_en, p.product_code].some((v) => v && v.toLowerCase().includes(q))));
  }, [data, query, status, category]);

  if (error) {
    return (
      <div style={box}>
        <p>โหลดข้อมูลไม่สำเร็จ: {error}</p>
        <button className="btn btn--secondary" type="button" onClick={reload}>ลองใหม่</button>
      </div>
    );
  }
  if (!data) return <p>กำลังโหลดสินค้า…</p>;

  const current = selected?.mode === "edit" ? data.products.find((p) => p.id === selected.id) ?? null : null;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end" }}>
          <label style={{ flex: "2 1 220px" }}>ค้นหา (ชื่อ, slug, รหัส)
            <input style={field} value={query} onChange={(e) => setQuery(e.target.value)} type="search" />
          </label>
          <label style={{ flex: "1 1 140px" }}>สถานะ
            <select style={field} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="">ทั้งหมด</option>
              <option value="published">เผยแพร่</option>
              <option value="draft">ฉบับร่าง</option>
            </select>
          </label>
          <label style={{ flex: "1 1 160px" }}>หมวดหมู่
            <select style={field} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">ทั้งหมด</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name_th}</option>)}
              <option value="-">ยังไม่มีหมวดหมู่</option>
            </select>
          </label>
          <button className="btn btn--primary" type="button" style={{ marginBottom: 16 }} onClick={() => select({ mode: "new" })}>
            เพิ่มสินค้าใหม่ (ฉบับร่าง)
          </button>
        </div>
        <p style={{ fontSize: 14 }}>
          แสดง {list.length} จาก {data.products.length} รายการ{" "}
          <button className="btn btn--secondary" type="button" onClick={() => { if (!dirty || window.confirm(LEAVE)) { setDirty(false); reload(); } }}>
            โหลดข้อมูลล่าสุด
          </button>
        </p>
        <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid #e4dccb", borderRadius: 6 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "left", background: "#f4efe3", color: INK, position: "sticky", top: 0 }}>
                <th style={{ padding: 8 }}>ชื่อ</th><th style={{ padding: 8 }}>หมวดหมู่</th>
                <th style={{ padding: 8 }}>สถานะ</th><th style={{ padding: 8 }}>รูปบนเว็บ</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}
                  onClick={() => select({ mode: "edit", id: p.id })}
                  style={{ cursor: "pointer", borderTop: "1px solid #eee", background: current?.id === p.id ? "#fbf7ee" : undefined, color: current?.id === p.id ? INK : undefined }}>
                  <td style={{ padding: 8 }}>
                    <button type="button" onClick={(e) => { e.stopPropagation(); select({ mode: "edit", id: p.id }); }}
                      style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}>
                      {p.name ?? <em>(ยังไม่มีชื่อ)</em>}
                    </button>
                    <div style={{ opacity: 0.7, fontSize: 12 }}>{p.slug}</div>
                  </td>
                  <td style={{ padding: 8 }}>{p.category_id ? catName.get(p.category_id) ?? p.category_id : "-"}</td>
                  <td style={{ padding: 8 }}>{p.status === "published" ? "เผยแพร่" : "ฉบับร่าง"}</td>
                  <td style={{ padding: 8 }}>{publicCount.get(p.id) ?? 0}</td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={4} style={{ padding: 12 }}>ไม่พบสินค้า</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <ProductEditor
          key={selected.mode === "edit" ? selected.id : "new"}
          sb={sb}
          userId={userId}
          row={current}
          categories={data.categories}
          products={data.products}
          images={current ? data.images.filter((i) => i.product_id === current.id) : []}
          onDirtyChange={setDirty}
          onSaved={async (id) => { await reload(); setSelected({ mode: "edit", id }); }}
          onClose={() => select(null)}
        />
      )}
    </div>
  );
}
