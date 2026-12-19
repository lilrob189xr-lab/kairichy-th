import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { OwnerSession } from "../core/types";
import { loadEnv } from "../config/env";
import { getStore } from "../runtime";

/**
 * The ONLY place an OwnerSession is created. It requires: a valid Supabase session, MFA level aal2,
 * and membership in org_owners. Anything else returns null, and every route treats null as 401/redirect.
 */
export async function getOwnerSession(): Promise<OwnerSession | null> {
  try {
    const env = loadEnv();
    const jar = await cookies();
    const sb = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: { getAll: () => jar.getAll(), setAll: (list: { name: string; value: string; options?: Record<string, unknown> }[]) => { try { list.forEach((c) => jar.set(c.name, c.value, c.options)); } catch { /* read-only context */ } } },
    });
    const { data: u } = await sb.auth.getUser(); // verifies the JWT with Supabase (not just decoding the cookie)
    if (!u.user) return null;
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") return null;
    const store = getStore();
    const orgId = await store.findOrgForOwner(u.user.id);
    if (!orgId) return null;
    return { userId: u.user.id, orgId, aal: "aal2" };
  } catch {
    return null; // fail closed
  }
}
