import { randomUUID } from "node:crypto";
import { registerAgents } from "@/server/agents/registry";
import type { ApprovalDeps } from "@/server/approvals/engine";
import type { OwnerSession } from "@/server/core/types";
import { MemoryStore } from "@/server/store/memory-store";

export const SECRET = "x".repeat(40);
export const ORG = "org-1";
export const OWNER: OwnerSession = { userId: "owner-1", orgId: ORG, aal: "aal2" };

export async function fixture(opts: { now?: () => Date } = {}) {
  const store = new MemoryStore();
  store.addOwner(ORG, OWNER.userId);
  await registerAgents(store, ORG, randomUUID);
  const approvals: ApprovalDeps = { store, secret: SECRET, envSource: {}, now: opts.now };
  return { store, approvals, exec: { store, secret: SECRET, envSource: {} as Record<string, string>, now: opts.now } };
}
