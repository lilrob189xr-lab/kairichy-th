"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hideImage, setImageAlt, showImage, swapImages } from "@/lib/admin-catalog";
import {
  HIDDEN_REASONS, HIDDEN_REASON_TH, altProblem, showProblem,
  type HiddenReason, type ImageRow, type ProductRow,
} from "@/lib/admin-rules";
import { box, errorBox, field } from "./ui";

// Existing photos only: reorder, show or hide, edit alt text. No uploads and no
// deletes in Phase 3a (no Storage bucket or policies exist).

interface Props {
  sb: SupabaseClient;
  product: ProductRow;
  images: ImageRow[];
  onChanged: () => Promise<void>;
}

export default function ImageManager({ sb, product, images, onChanged }: Props) {
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);
  const [alts, setAlts] = useState<Record<number, string>>({});
  const [reasons, setReasons] = useState<Record<number, HiddenReason>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const altOf = (i: ImageRow) => alts[i.id] ?? i.alt ?? "";
  const publicCount = sorted.filter((i) => i.is_public).length;

  async function act(fn: () => Promise<{ ok: boolean; message?: string }>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      const r = await fn();
      if (!r.ok) {
        setMessage({ ok: false, text: r.message ?? "บันทึกไม่สำเร็จ" });
      } else {
        setMessage({ ok: true, text: done });
      }
      await onChanged();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  }

  const saveAlt = (img: ImageRow) => {
    const alt = altOf(img);
    const p = altProblem(img, alt);
    if (p) return setMessage({ ok: false, text: p });
    act(async () => {
      const r = await setImageAlt(sb, img, alt);
      if (r.ok) setAlts(({ [img.id]: _, ...rest }) => rest);
      return r;
    }, "บันทึกคำอธิบายรูปแล้ว");
  };

  const hide = (img: ImageRow) => {
    const reason = reasons[img.id];
    if (!reason) return setMessage({ ok: false, text: "เลือกเหตุผลที่ซ่อนรูปก่อน" });
    if (product.status === "published" && publicCount === 1 &&
      !window.confirm("นี่คือรูปสุดท้ายที่แสดงบนเว็บ ถ้าซ่อน สินค้านี้จะไม่แสดงบนเว็บไซต์จนกว่าจะมีรูปแสดงอีกครั้ง ยืนยันหรือไม่")) return;
    act(() => hideImage(sb, img, reason), "ซ่อนรูปแล้ว");
  };

  const show = (img: ImageRow) => {
    const alt = altOf(img);
    const p = showProblem(img, alt);
    if (p) return setMessage({ ok: false, text: p });
    if (!window.confirm(`แสดงรูปนี้บนเว็บ? (เดิมซ่อนไว้เพราะ: ${img.hidden_reason ? HIDDEN_REASON_TH[img.hidden_reason] : "-"})`)) return;
    act(async () => {
      const r = await showImage(sb, img, alt);
      if (r.ok) setAlts(({ [img.id]: _, ...rest }) => rest);
      return r;
    }, "แสดงรูปบนเว็บแล้ว");
  };

  const move = (img: ImageRow, dir: -1 | 1) => {
    const idx = sorted.findIndex((i) => i.id === img.id);
    const other = sorted[idx + dir];
    if (!other) return;
    act(() => swapImages(sb, sorted, img.id, other.id), "เปลี่ยนลำดับรูปแล้ว");
  };

  return (
    <section style={{ marginTop: 32 }}>
      <h3>รูปสินค้า ({publicCount} รูปแสดงบนเว็บ จาก {sorted.length} รูป)</h3>
      <p style={{ fontSize: 14, color: "#b9b3a3" }}>
        จัดการได้เฉพาะรูปที่มีอยู่แล้ว: เรียงลำดับ แสดง/ซ่อน และแก้คำอธิบายรูป รูปแรกที่แสดงบนเว็บคือรูปหลักของสินค้า
      </p>
      {message && <p role="status" style={message.ok ? box : errorBox}>{message.text}</p>}
      {sorted.length === 0 && <p>สินค้านี้ยังไม่มีรูป (การเพิ่มรูปใหม่ยังไม่เปิดในรอบนี้)</p>}
      <ol style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
        {sorted.map((img, idx) => (
          <li key={img.id} style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 12, border: "1px solid #e4dccb", borderRadius: 6, opacity: img.is_public ? 1 : 0.75 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.thumb_src ?? img.src} alt={img.alt ?? ""} width={96} height={96}
              style={{ objectFit: "cover", borderRadius: 4, background: "#f4efe3" }} />
            <div style={{ flex: "1 1 260px" }}>
              <div style={{ fontSize: 13, color: "#b9b3a3" }}>
                #{idx + 1} · {img.asset_id} · {img.is_public ? "แสดงบนเว็บ" : `ซ่อนอยู่ (${img.hidden_reason ? HIDDEN_REASON_TH[img.hidden_reason] : "-"})`}
              </div>
              <label style={{ fontSize: 14 }}>คำอธิบายรูป (alt)
                <input style={{ ...field, margin: "4px 0 8px" }} value={altOf(img)}
                  onChange={(e) => setAlts((a) => ({ ...a, [img.id]: e.target.value }))} />
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <button className="btn btn--secondary" type="button" disabled={busy || altOf(img) === (img.alt ?? "")} onClick={() => saveAlt(img)}>บันทึก alt</button>
                <button className="btn btn--secondary" type="button" disabled={busy || idx === 0} onClick={() => move(img, -1)} aria-label="เลื่อนขึ้น">↑</button>
                <button className="btn btn--secondary" type="button" disabled={busy || idx === sorted.length - 1} onClick={() => move(img, 1)} aria-label="เลื่อนลง">↓</button>
                {img.is_public ? (
                  <>
                    <select aria-label="เหตุผลที่ซ่อน" style={{ ...field, width: "auto", margin: 0, padding: 8 }} value={reasons[img.id] ?? ""}
                      onChange={(e) => setReasons((r) => ({ ...r, [img.id]: e.target.value as HiddenReason }))}>
                      <option value="">เหตุผลที่ซ่อน…</option>
                      {HIDDEN_REASONS.map((h) => <option key={h} value={h}>{HIDDEN_REASON_TH[h]}</option>)}
                    </select>
                    <button className="btn btn--secondary" type="button" disabled={busy} onClick={() => hide(img)}>ซ่อนจากเว็บ</button>
                  </>
                ) : (
                  <button className="btn btn--secondary" type="button" disabled={busy || img.hidden_reason === "photo-file-missing"} onClick={() => show(img)}>แสดงบนเว็บ</button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
