import { createBrowserClient } from "@supabase/ssr";

/** Browser client: anon key only. The service role key is never available to browser code. */
export function browserClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "");
}
