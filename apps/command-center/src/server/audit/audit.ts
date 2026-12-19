import { randomUUID } from "node:crypto";
import { canonicalJson, sha256 } from "../core/canonical";
import type { AuditRow } from "../core/types";
import type { Store } from "../store/store";

export async function writeAudit(store: Store, orgId: string, actor: string, action: string, target: string | null, detail: unknown = {}): Promise<AuditRow> {
  return store.appendAudit(orgId, (prevHash, seq) => {
    const at = new Date().toISOString();
    const base = { id: randomUUID(), orgId, seq, actor, action, target, detail, at, prevHash };
    return { ...base, rowHash: sha256(canonicalJson(base)) };
  });
}

/** Verifies the hash chain; returns the first broken seq or null. */
export function verifyAuditChain(rows: AuditRow[]): number | null {
  let prev = "GENESIS";
  for (const r of rows) {
    const { rowHash, ...base } = r;
    if (r.prevHash !== prev || sha256(canonicalJson(base)) !== rowHash) return r.seq;
    prev = rowHash;
  }
  return null;
}
