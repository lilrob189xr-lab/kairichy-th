import "server-only";
import { loadEnv } from "./config/env";
import { GrokClient } from "./llm/grok-client";
import { SupabaseStore } from "./store/supabase-store";
import type { ApprovalDeps } from "./approvals/engine";

let store: SupabaseStore | undefined;

export function getStore(): SupabaseStore {
  if (!store) {
    const env = loadEnv();
    store = new SupabaseStore(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  }
  return store;
}
export const getApprovalDeps = (): ApprovalDeps => ({ store: getStore(), secret: loadEnv().APPROVAL_SECRET });
export const getLlm = () => { const e = loadEnv(); return new GrokClient({ apiKey: e.XAI_API_KEY, model: e.XAI_MODEL, baseUrl: e.XAI_BASE_URL }); };
