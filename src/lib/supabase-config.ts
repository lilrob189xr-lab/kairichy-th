// Supabase Project A. The URL and the publishable key are public by design
// (they ship to every browser); data access is enforced by RLS and
// private.is_admin(), which requires an MFA (aal2) session.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://waaspffxykxvoxgdmplt.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_ohVB8YuMAJBb5V8MyaFusg_X3Q2EObv";
