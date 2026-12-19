"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function PostButton({ url, body, label, confirm, danger }: { url: string; body?: unknown; label: string; confirm?: string; danger?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true); setMsg("");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? "OK" : String(j.error ?? j.reason ?? j.status ?? r.status));
    router.refresh();
  }
  return (<span><button className={danger ? "btn danger" : "btn"} disabled={busy} onClick={go}>{busy ? "…" : label}</button>{msg && <small className="muted"> {msg}</small>}</span>);
}
