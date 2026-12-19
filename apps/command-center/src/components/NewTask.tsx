"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const AGENTS = [["website_seo", "Website SEO"], ["google_business", "Google Business Profile"], ["meta_ads", "Meta Ads"], ["google_ads", "Google Ads"]];

export function NewTask() {
  const router = useRouter();
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agentKey: f.get("agentKey"), title: f.get("title"), input: f.get("input") }) });
    if (r.ok) { (e.target as HTMLFormElement).reset(); setErr(""); router.refresh(); } else setErr("Could not create task");
  }
  return (
    <form onSubmit={submit} className="card stack">
      <h2>New task</h2>
      <label>Agent<select name="agentKey">{AGENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label>Title<input name="title" required maxLength={200} /></label>
      <label>Request<textarea name="input" rows={4} maxLength={4000} /></label>
      <button className="btn" type="submit">Create task</button>{err && <small className="err">{err}</small>}
    </form>
  );
}
