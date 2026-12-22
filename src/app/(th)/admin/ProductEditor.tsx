"use client";

import { useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDraft, saveProduct, setStatus } from "@/lib/admin-catalog";
import {
  PRODUCT_TYPES, VERIFICATIONS, diffPatch, emptyForm, formIsDirty, formToValues, publishProblems, rowToForm,
  type CategoryRow, type FormErrors, type ImageRow, type ProductForm, type ProductRow,
} from "@/lib/admin-rules";
import { SPEC_LIMITS } from "@/lib/spec-rules";
import AiDescriptionDraft from "./AiDescriptionDraft";
import History from "./History";
import ImageManager from "./ImageManager";
import { box, errText, errorBox, field } from "./ui";

const TYPE_TH: Record<string, string> = {
  ring: "แหวน", necklace: "สร้อยคอ", earrings: "ต่างหู", bracelet: "กำไล/สร้อยข้อมือ", pendant: "จี้",
  set: "เครื่องประดับชุด", watch: "นาฬิกา", belt: "เข็มขัด/สร้อยเอว", other: "อื่น ๆ",
};
const VERIFICATION_TH: Record<string, string> = {
  "owner-confirmed": "เจ้าของยืนยันรูปแล้ว",
  "photo-needs-owner-confirmation": "รูปยังรอเจ้าของยืนยัน",
};

interface Props {
  sb: SupabaseClient;
  userId: string;
  row: ProductRow | null; // null = new draft
  categories: CategoryRow[];
  products: ProductRow[];
  images: ImageRow[];
  onDirtyChange: (dirty: boolean) => void;
  onSaved: (id: string) => Promise<void>;
  onClose: () => void;
}

export default function ProductEditor({ sb, userId, row, categories, products, images, onDirtyChange, onSaved, onClose }: Props) {
  // The row this form is based on: its updated_at guards every save.
  const [base, setBase] = useState<ProductRow | null>(row);
  const [form, setForm] = useState<ProductForm>(row ? rowToForm(row) : emptyForm());
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [conflict, setConflict] = useState<ProductRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const dirty = formIsDirty(base, form);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  // A reload brought a newer row: take it only if nothing is being edited.
  useEffect(() => {
    if (row && base && row.updated_at !== base.updated_at && !formIsDirty(base, form)) {
      setBase(row);
      setForm(rowToForm(row));
    }
  }, [row]); // eslint-disable-line react-hooks/exhaustive-deps

  // The two priority fields are shown only when the database has them (migration 0006 applied).
  const priorityOn = useMemo(() => products.some((p) => "luxury_brand" in p), [products]);

  const publicImages = useMemo(() => images.filter((i) => i.is_public).length, [images]);
  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try { await fn(); } catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) }); }
    finally { setBusy(false); }
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      const checked = formToValues(form, categories);
      if (checked.errors) {
        setErrors(checked.errors);
        setMessage({ ok: false, text: "ยังบันทึกไม่ได้ แก้ช่องที่มีข้อความสีแดงก่อน" });
        return;
      }
      setErrors({});
      if (!base) {
        const r = await createDraft(sb, checked.values, products);
        if (!r.ok) return setMessage({ ok: false, text: r.message });
        setBase(r.row);
        setForm(rowToForm(r.row));
        await onSaved(r.row.id);
        return;
      }
      const patch = diffPatch(base, checked.values);
      if (Object.keys(patch).length === 0) return setMessage({ ok: true, text: "ไม่มีข้อมูลที่เปลี่ยน" });
      if ("slug" in patch && base.status === "published" &&
        !window.confirm(`เปลี่ยน slug จาก "${base.slug}" เป็น "${patch.slug}"\nURL เดิมจะพาไป URL ใหม่อัตโนมัติ และใช้ slug เดิมกับสินค้าอื่นไม่ได้อีก ยืนยันหรือไม่`)) return;
      const r = await saveProduct(sb, base, patch);
      if (!r.ok) {
        if (r.kind === "conflict") setConflict(r.current);
        return setMessage({ ok: false, text: r.message });
      }
      setBase(r.row);
      setForm(rowToForm(r.row));
      setConflict(null);
      setVersion((v) => v + 1);
      setMessage({ ok: true, text: "บันทึกแล้ว (เว็บไซต์จะแสดงข้อมูลใหม่ภายในประมาณ 5 นาที)" });
      await onSaved(r.row.id);
    });
  };

  const changeStatus = (next: "draft" | "published") => act(async () => {
    if (!base) return;
    if (dirty) return setMessage({ ok: false, text: "บันทึกหรือยกเลิกการแก้ไขก่อนเปลี่ยนสถานะ" });
    if (next === "published") {
      const problems = publishProblems(base, publicImages);
      if (problems.length) return setMessage({ ok: false, text: "ยังเผยแพร่ไม่ได้: " + problems.join(", ") });
      if (!window.confirm(`เผยแพร่ "${base.name}" บนเว็บไซต์?\nลูกค้าจะเห็นสินค้านี้ภายในประมาณ 5 นาที`)) return;
    } else if (!window.confirm(`ยกเลิกการเผยแพร่ "${base.name ?? base.slug}"?\nสินค้านี้จะหายจากเว็บไซต์ภายในประมาณ 5 นาที (ข้อมูลไม่ถูกลบ)`)) return;
    const r = await setStatus(sb, base, next);
    if (!r.ok) {
      if (r.kind === "conflict") setConflict(r.current);
      return setMessage({ ok: false, text: r.message });
    }
    setBase(r.row);
    setForm(rowToForm(r.row));
    setVersion((v) => v + 1);
    setMessage({ ok: true, text: next === "published" ? "เผยแพร่แล้ว" : "ยกเลิกการเผยแพร่แล้ว" });
    await onSaved(r.row.id);
  });

  const takeLatest = () => {
    if (!conflict) return;
    if (dirty && !window.confirm("ทิ้งการแก้ไขของคุณแล้วโหลดข้อมูลล่าสุด?")) return;
    setBase(conflict);
    setForm(rowToForm(conflict));
    setConflict(null);
    setMessage(null);
  };

  const text = (k: keyof ProductForm, label: string, opts: { multiline?: boolean; hint?: string } = {}) => (
    <label>
      {label}{opts.hint && <span style={{ color: "#b9b3a3", fontSize: 13 }}> ({opts.hint})</span>}
      {opts.multiline ? (
        <textarea style={{ ...field, minHeight: 90 }} value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} />
      ) : (
        <input style={field} value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} />
      )}
      {errors[k] && <p style={errText}>{errors[k]}</p>}
    </label>
  );
  const flag = (k: keyof ProductForm, label: string) => (
    <div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "-6px 0 16px" }}>
        <input type="checkbox" checked={form[k] as boolean} onChange={(e) => set(k, e.target.checked as never)} />
        {label}
      </label>
      {errors[k] && <p style={errText}>{errors[k]}</p>}
    </div>
  );

  return (
    <section style={{ borderTop: "2px solid #c9a96e", paddingTop: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>{base ? base.name ?? base.slug : "เพิ่มสินค้าใหม่ (ฉบับร่าง)"}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {base && (
            <span style={{ ...box, padding: "6px 10px" }}>
              สถานะ: {base.status === "published" ? "เผยแพร่" : "ฉบับร่าง"}{dirty && " · มีการแก้ไขที่ยังไม่บันทึก"}
            </span>
          )}
          <button className="btn btn--secondary" type="button" onClick={onClose}>ปิด</button>
        </div>
      </div>

      {message && <p role="status" style={{ ...(message.ok ? box : errorBox), marginTop: 12 }}>{message.text}</p>}
      {conflict && (
        <div style={{ ...errorBox, marginTop: 12 }}>
          <p style={{ marginTop: 0 }}>มีคนบันทึกสินค้านี้หลังจากที่คุณเปิดไว้ (เวลา {new Date(conflict.updated_at).toLocaleString("th-TH")}) ข้อมูลของคุณยังไม่ถูกบันทึก</p>
          <button className="btn btn--secondary" type="button" onClick={takeLatest}>โหลดข้อมูลล่าสุด (ทิ้งการแก้ไขของคุณ)</button>
        </div>
      )}

      <form onSubmit={save} style={{ marginTop: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0 24px" }}>
          <div>
            {text("slug", "slug (ส่วนท้ายของ URL)", { hint: base ? "เปลี่ยนแล้ว URL เดิมจะพาไป URL ใหม่" : "ใช้เป็นรหัสสินค้าด้วย เปลี่ยนรหัสภายหลังไม่ได้" })}
            {text("name", "ชื่อสินค้า (ไทย)")}
            {text("name_en", "ชื่อสินค้า (อังกฤษ)")}
            {flag("confirmed_name", "เจ้าของยืนยันชื่อแล้ว")}
            <label>หมวดหมู่
              <select style={field} value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
                <option value="">(ไม่ระบุ)</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name_th}</option>)}
              </select>
              {errors.category_id && <p style={errText}>{errors.category_id}</p>}
            </label>
            {flag("confirmed_category", "เจ้าของยืนยันหมวดหมู่แล้ว")}
            <label>ประเภท
              <select style={field} value={form.product_type} onChange={(e) => set("product_type", e.target.value)}>
                <option value="">(ไม่ระบุ)</option>
                {PRODUCT_TYPES.map((t) => <option key={t} value={t}>{TYPE_TH[t]}</option>)}
              </select>
              {errors.product_type && <p style={errText}>{errors.product_type}</p>}
            </label>
            {flag("confirmed_product_type", "เจ้าของยืนยันประเภทแล้ว")}
            {text("description", "คำอธิบาย", { multiline: true })}
            <AiDescriptionDraft
              key={base?.id ?? "new"}
              sb={sb}
              input={{
                name: form.name,
                category: categories.find((c) => c.id === form.category_id)?.name_th ?? "",
                product_type: TYPE_TH[form.product_type] ?? "",
                material: form.material, gold_weight: form.gold_weight, diamond_weight: form.diamond_weight,
                ring_size: form.ring_size, attributes: form.attributes,
              }}
              current={form.description}
              onUse={(d) => setForm((f) => ({ ...f, description: d, confirmed_description: false }))}
            />
            {flag("confirmed_description", "เจ้าของยืนยันคำอธิบายแล้ว")}
          </div>
          <div>
            {priorityOn && (
              <fieldset style={{ border: "1px solid #e4dccb", borderRadius: 6, padding: 12, marginBottom: 16 }}>
                <legend>ลำดับในหน้าคอลเลกชัน</legend>
                <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input type="checkbox" checked={form.luxury_brand} onChange={(e) => set("luxury_brand", e.target.checked)} />
                  สินค้าแบรนด์หรู (Luxury Brand) แสดงก่อนสินค้าอื่น
                </label>
                {text("featured_rank", "ลำดับสินค้าแนะนำ", { hint: "เลขน้อยแสดงก่อนในกลุ่มเดียวกัน เว้นว่าง = ไม่จัดลำดับ" })}
              </fieldset>
            )}
            <label>การยืนยันรูป
              <select style={field} value={form.verification} onChange={(e) => set("verification", e.target.value)}>
                <option value="">(ไม่ระบุ)</option>
                {VERIFICATIONS.map((v) => <option key={v} value={v}>{VERIFICATION_TH[v]}</option>)}
              </select>
              {errors.verification && <p style={errText}>{errors.verification}</p>}
            </label>
            {text("product_code", "รหัสสินค้า")}
            {flag("confirmed_product_code", "เจ้าของยืนยันรหัสแล้ว")}
            {text("price", "ราคา (บาท)", { hint: "เว้นว่างถ้าไม่แสดงราคา" })}
            {flag("confirmed_price", "เจ้าของยืนยันราคาแล้ว")}
            {text("material", "วัสดุ")}
            {text("gold_weight", "น้ำหนักทอง")}
            {text("diamond_weight", "น้ำหนักเพชร")}
            {text("ring_size", "ไซซ์")}
            <fieldset style={{ border: "1px solid #e4dccb", borderRadius: 6, padding: 12, marginBottom: 16 }}>
              <legend>สเปกเพิ่มเติม (ไม่เกิน {SPEC_LIMITS.items} รายการ)</legend>
              {form.attributes.map((a, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "start" }}>
                  <input aria-label={`ชื่อสเปก ${i + 1}`} placeholder="ชื่อ" style={{ ...field, margin: "4px 0", flex: 1 }} value={a.label}
                    onChange={(e) => set("attributes", form.attributes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input aria-label={`ค่าสเปก ${i + 1}`} placeholder="ค่า" style={{ ...field, margin: "4px 0", flex: 2 }} value={a.value}
                    onChange={(e) => set("attributes", form.attributes.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                  <button type="button" className="btn btn--secondary" aria-label={`ลบสเปก ${i + 1}`}
                    onClick={() => set("attributes", form.attributes.filter((_, j) => j !== i))}>ลบ</button>
                </div>
              ))}
              <button type="button" className="btn btn--secondary" disabled={form.attributes.length >= SPEC_LIMITS.items}
                onClick={() => set("attributes", [...form.attributes, { label: "", value: "" }])}>เพิ่มสเปก</button>
              {errors.attributes && <p style={{ ...errText, marginTop: 8 }}>{errors.attributes}</p>}
            </fieldset>
            {flag("confirmed_attributes", "เจ้าของยืนยันสเปกแล้ว")}
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button className="btn btn--primary" type="submit" disabled={busy || (!!base && !dirty)}>
            {base ? "บันทึกการแก้ไข" : "สร้างฉบับร่าง"}
          </button>
          {base && dirty && (
            <button className="btn btn--secondary" type="button" disabled={busy}
              onClick={() => { if (window.confirm("ยกเลิกการแก้ไขทั้งหมดที่ยังไม่บันทึก?")) { setForm(rowToForm(base)); setErrors({}); } }}>
              ยกเลิกการแก้ไข
            </button>
          )}
          {base && base.status === "draft" && (
            <button className="btn btn--secondary" type="button" disabled={busy} onClick={() => changeStatus("published")}>เผยแพร่</button>
          )}
          {base && base.status === "published" && (
            <button className="btn btn--secondary" type="button" disabled={busy} onClick={() => changeStatus("draft")}>ยกเลิกการเผยแพร่</button>
          )}
        </div>
        {base && base.status === "draft" && publishProblems(base, publicImages).length > 0 && (
          <p style={{ fontSize: 14, color: "#b9b3a3" }}>ก่อนเผยแพร่: {publishProblems(base, publicImages).join(", ")}</p>
        )}
      </form>

      {base && (
        <>
          <ImageManager sb={sb} product={base} images={images}
            onChanged={async () => { setVersion((v) => v + 1); await onSaved(base.id); }} />
          <History sb={sb} userId={userId} productId={base.id} imageIds={images.map((i) => i.id)} version={version} />
        </>
      )}
    </section>
  );
}
