"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { missingFields, type DraftInput } from "@/lib/ai-description";
import { box, errorBox } from "./ui";

interface Props {
  sb: SupabaseClient;
  input: DraftInput;
  current: string; // text already in the description field
  onUse: (draft: string) => void;
}

// Nothing is saved here: "use" only fills the form field.
export default function AiDescriptionDraft({ sb, input, current, onUse }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ text: string; from: string } | null>(null);
  const missing = missingFields(input);
  const stale = draft !== null && draft.from !== JSON.stringify(input);

  async function request() {
    const from = JSON.stringify(input);
    setBusy(true);
    setError(null);
    setDraft(null);
    try {
      const { data } = await sb.auth.getSession();
      const res = await fetch("/api/admin/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: from,
      });
      const json = (await res.json().catch(() => ({}))) as { draft?: string; error?: string };
      if (!res.ok || !json.draft) return setError(json.error ?? "ร่างไม่สำเร็จ ลองใหม่อีกครั้ง");
      setDraft({ text: json.draft, from });
    } catch {
      setError("เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  const use = () => {
    if (!draft) return;
    if (current.trim() && !window.confirm("แทนที่คำอธิบายเดิมด้วยร่างนี้?")) return;
    onUse(draft.text);
    setDraft(null);
  };

  return (
    <div style={{ margin: "-6px 0 16px" }}>
      <button className="btn btn--secondary" type="button" onClick={request} disabled={busy || missing.length > 0}>
        {busy ? "กำลังร่าง…" : "ร่างด้วย AI"}
      </button>
      {missing.length > 0 && (
        <p style={{ color: "#b9b3a3", fontSize: 13, margin: "6px 0 0" }}>กรอกก่อนจึงร่างได้: {missing.join(", ")}</p>
      )}
      {error && <p role="status" style={{ ...errorBox, marginBottom: 0 }}>{error}</p>}
      {draft && (
        <div role="status" style={{ marginTop: 8 }}>
          <p style={{ ...box, margin: 0, whiteSpace: "pre-wrap" }}>{draft.text}</p>
          <p style={{ fontSize: 14, color: "#b9b3a3", margin: "6px 0" }}>
            {stale ? "ข้อมูลสินค้าเปลี่ยนหลังร่าง กดร่างใหม่ก่อนใช้" : "ตรวจทุกคำก่อนใช้ ยังไม่ได้บันทึก"}
          </p>
          {/* Buttons stay outside the light panel: the theme colours them for the dark page. */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!stale && <button className="btn btn--primary" type="button" onClick={use}>ใช้ข้อความนี้</button>}
            <button className="btn btn--secondary" type="button" onClick={() => setDraft(null)}>ทิ้ง</button>
          </div>
        </div>
      )}
    </div>
  );
}
