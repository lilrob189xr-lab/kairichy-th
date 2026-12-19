import "server-only";
import { NextResponse } from "next/server";
import { getOwnerSession } from "../auth/owner";
import type { OwnerSession } from "../core/types";

/** CSRF defence for cookie-authenticated JSON endpoints: JSON content type + same-origin. */
export function sameOriginJson(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return false;
  try { if (new URL(origin).host !== host) return false; } catch { return false; }
  return (req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");
}

export async function ownerOrError(req: Request): Promise<{ owner: OwnerSession } | { error: NextResponse }> {
  if (!sameOriginJson(req)) return { error: NextResponse.json({ error: "bad_request" }, { status: 403 }) };
  const owner = await getOwnerSession();
  if (!owner) return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  return { owner };
}
