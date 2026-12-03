"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Supabase Project A. The URL and the publishable key are public by design
// (they ship to every browser); data access is enforced by RLS and
// private.is_admin(), which requires an MFA (aal2) session.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://waaspffxykxvoxgdmplt.supabase.co";
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_ohVB8YuMAJBb5V8MyaFusg_X3Q2EObv";

let client: SupabaseClient | null = null;

export function supabaseBrowser(): SupabaseClient {
  if (!client) {
    client = createClient(url, publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    });
  }
  return client;
}
