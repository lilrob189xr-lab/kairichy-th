import { randomUUID } from "node:crypto";
import type { AgentKey, MemoryRow } from "../core/types";
import type { Store } from "../store/store";

/** Trust is decided by the caller in code, never by model output. Model-written memory is always `untrusted_external`. */
export async function remember(store: Store, p: { orgId: string; agentKey: AgentKey | null; kind: string; content: string; trust: MemoryRow["trust"]; source: string; ttlDays?: number }): Promise<MemoryRow> {
  const now = new Date();
  const row: MemoryRow = {
    id: randomUUID(), orgId: p.orgId, agentKey: p.agentKey, kind: p.kind.slice(0, 60), content: p.content.slice(0, 4000),
    trust: p.trust, source: p.source.slice(0, 120), createdAt: now.toISOString(),
    expiresAt: p.ttlDays ? new Date(now.getTime() + p.ttlDays * 86_400_000).toISOString() : null,
  };
  await store.insertMemory(row);
  return row;
}
export const recall = (store: Store, orgId: string, agentKey: AgentKey) => store.listMemory(orgId, agentKey, new Date().toISOString());
