import { NextResponse } from "next/server";

/** Liveness + configuration presence only. No secrets, no data, no DB call. */
export async function GET() {
  const required = ["XAI_API_KEY", "XAI_MODEL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "APPROVAL_SECRET", "ENCRYPTION_KEY"];
  const missing = required.filter((k) => !process.env[k]);
  return NextResponse.json({ ok: missing.length === 0, missingCount: missing.length, stopEnv: ["1", "true", "yes", "on"].includes((process.env.GLOBAL_STOP ?? "").toLowerCase()) }, { status: missing.length ? 503 : 200 });
}
