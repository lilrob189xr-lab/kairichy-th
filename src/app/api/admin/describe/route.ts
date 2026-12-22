// POST /api/admin/describe: a Thai description draft for the Admin product form.
// Admin only: the caller's own Supabase token must be able to read admin_users,
// which RLS allows only for private.is_admin() (admin row + aal2). No service_role.
// The model is reached through Vercel AI Gateway (OIDC on Vercel, no API key).
import { createClient } from "@supabase/supabase-js";
import { generateText } from "ai";
import { NextResponse } from "next/server";
import { handleDescribe, type Deps } from "@/lib/ai-describe-handler";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase-config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODEL = "anthropic/claude-haiku-5.5";
const MAX_BODY = 8 * 1024;

const deps: Deps = {
  async isAdmin(token) {
    const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await sb.from("admin_users").select("user_id").limit(1);
    return !error && !!data && data.length > 0;
  },
  async generate(system, prompt) {
    const { text, finishReason } = await generateText({
      model: MODEL,
      instructions: system,
      prompt,
      maxOutputTokens: 1500, // Thai takes several tokens per word; the draft itself is capped at 600 characters.
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(30_000),
    });
    return { text, finishReason };
  },
};

export async function POST(request: Request) {
  const raw = await request.text();
  let body: unknown = null;
  if (Buffer.byteLength(raw) <= MAX_BODY) {
    try { body = JSON.parse(raw); } catch { /* handled as bad input */ }
  }
  const r = await handleDescribe(request.headers.get("authorization"), body, deps);
  return NextResponse.json(r.json, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
