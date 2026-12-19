import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Stable JSON: keys sorted recursively, no undefined. Same payload => same bytes. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sort(value));
}

function sort(v: unknown): unknown {
  if (v === undefined) return null;
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(sort);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v as object).sort()) {
    const val = (v as Record<string, unknown>)[k];
    if (val !== undefined) out[k] = sort(val);
  }
  return out;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const payloadHash = (payload: unknown) => sha256(canonicalJson(payload));

/** HMAC binds the immutable fields of an approval request. */
export function signApproval(secret: string, fields: { id: string; orgId: string; agentKey: string; actionType: string; payloadHash: string; expiresAt: string }): string {
  const msg = canonicalJson(fields);
  return createHmac("sha256", secret).update(msg).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}
