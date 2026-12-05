"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadHistory } from "@/lib/admin-catalog";
import { changedFields, type AuditRow } from "@/lib/admin-rules";
import { INK } from "./ui";

// Read only: audit_log rows come only from the database trigger and cannot be
// edited or deleted by anyone (append-only trigger, no write grant).

const ACTION_TH = { INSERT: "สร้าง", UPDATE: "แก้ไข", DELETE: "ลบ" } as const;

interface Props { sb: SupabaseClient; userId: string; productId: string; imageIds: number[]; version: number }

export default function History({ sb, userId, productId, imageIds, version }: Props) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ids = imageIds.join(",");

  useEffect(() => {
    let live = true;
    loadHistory(sb, productId, ids ? ids.split(",").map(Number) : [])
      .then((r) => { if (live) { setRows(r); setError(null); } })
      .catch((e) => { if (live) setError(e instanceof Error ? e.message : String(e)); });
    return () => { live = false; };
  }, [sb, productId, ids, version]);

  return (
    <section style={{ marginTop: 32 }}>
      <h3>ประวัติการแก้ไข (อ่านอย่างเดียว)</h3>
      {error && <p>โหลดประวัติไม่สำเร็จ: {error}</p>}
      {!rows && !error && <p>กำลังโหลด…</p>}
      {rows && rows.length === 0 && <p>ยังไม่มีประวัติ</p>}
      {rows && rows.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", background: "#f4efe3", color: INK }}>
                <th style={{ padding: 6 }}>เวลา</th><th style={{ padding: 6 }}>รายการ</th>
                <th style={{ padding: 6 }}>ผู้ทำ</th><th style={{ padding: 6 }}>ช่องที่เปลี่ยน</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid #eee" }}>
                  <td style={{ padding: 6, whiteSpace: "nowrap" }}>{new Date(r.occurred_at).toLocaleString("th-TH")}</td>
                  <td style={{ padding: 6 }}>{ACTION_TH[r.action]}{r.table_name === "product_images" ? ` รูป #${r.record_id}` : " สินค้า"}</td>
                  <td style={{ padding: 6 }}>
                    {r.actor_id === userId ? "คุณ" : r.actor_id ? r.actor_id.slice(0, 8) : r.actor_role ?? "ระบบ"}
                  </td>
                  <td style={{ padding: 6 }}>{r.action === "UPDATE" ? changedFields(r).join(", ") || "-" : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
