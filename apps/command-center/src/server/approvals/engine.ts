import { randomUUID } from "node:crypto";
import { payloadHash, safeEqualHex, signApproval } from "../core/canonical";
import { checkAgentMayPropose } from "../core/policy";
import type { AgentKey, ApprovalRow, OwnerSession } from "../core/types";
import { writeAudit } from "../audit/audit";
import type { Store } from "../store/store";
import { isStopped } from "../execution/stop";

export interface ApprovalDeps { store: Store; secret: string; now?: () => Date; envSource?: Record<string, string | undefined> }

export const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const nowOf = (d: ApprovalDeps) => (d.now ? d.now() : new Date());

export class ApprovalError extends Error {
  constructor(public code: string, message?: string) { super(message ?? code); }
}

function sign(secret: string, a: Pick<ApprovalRow, "id" | "orgId" | "agentKey" | "actionType" | "payloadHash" | "expiresAt">) {
  return signApproval(secret, { id: a.id, orgId: a.orgId, agentKey: a.agentKey, actionType: a.actionType, payloadHash: a.payloadHash, expiresAt: a.expiresAt });
}

/** An agent (or the orchestrator on its behalf) files a proposal. This is the ONLY thing agents can do; it grants nothing. */
export async function createProposal(
  d: ApprovalDeps,
  p: { orgId: string; taskId: string | null; agentKey: AgentKey; actionType: string; payload: unknown; ttlMs?: number },
): Promise<ApprovalRow> {
  const agent = await d.store.getAgent(p.orgId, p.agentKey);
  const decision = checkAgentMayPropose(agent, p.actionType);
  if (!decision.allowed) {
    await writeAudit(d.store, p.orgId, `agent:${p.agentKey}`, "proposal.denied", p.actionType, { reason: decision.reason });
    throw new ApprovalError(decision.reason);
  }
  const id = randomUUID();
  const now = nowOf(d);
  const row: ApprovalRow = {
    id, orgId: p.orgId, taskId: p.taskId, agentKey: p.agentKey, actionType: p.actionType,
    payload: p.payload, payloadHash: payloadHash(p.payload), signature: "",
    status: "pending", expiresAt: new Date(now.getTime() + (p.ttlMs ?? DEFAULT_TTL_MS)).toISOString(),
    createdAt: now.toISOString(), decidedBy: null, decidedAt: null, consumedAt: null, supersededBy: null,
  };
  row.signature = sign(d.secret, row);
  await d.store.insertApproval(row);
  await d.store.addApprovalEvent({ id: randomUUID(), approvalId: id, type: "created", actor: `agent:${p.agentKey}`, at: row.createdAt, detail: { actionType: p.actionType, payloadHash: row.payloadHash } });
  await writeAudit(d.store, p.orgId, `agent:${p.agentKey}`, "proposal.created", id, { actionType: p.actionType, payloadHash: row.payloadHash });
  return row;
}

/** Changing a proposal never edits the old one: the old request is superseded and a NEW request needs a NEW approval. */
export async function reviseProposal(d: ApprovalDeps, oldId: string, newPayload: unknown): Promise<ApprovalRow> {
  const old = await d.store.getApproval(oldId);
  if (!old) throw new ApprovalError("not_found");
  if (old.status !== "pending" && old.status !== "approved") throw new ApprovalError("not_revisable");
  const created = await createProposal(d, { orgId: old.orgId, taskId: old.taskId, agentKey: old.agentKey, actionType: old.actionType, payload: newPayload });
  const ok = await d.store.transitionApproval(oldId, old.status, "superseded", { supersededBy: created.id });
  if (!ok) throw new ApprovalError("state_changed");
  await d.store.addApprovalEvent({ id: randomUUID(), approvalId: oldId, type: "superseded", actor: "system", at: nowOf(d).toISOString(), detail: { by: created.id } });
  await writeAudit(d.store, old.orgId, "system", "proposal.superseded", oldId, { by: created.id });
  return created;
}

/** Only a verified, aal2 owner of the SAME org can decide. */
async function assertOwner(d: ApprovalDeps, owner: OwnerSession, orgId: string) {
  if (!owner || owner.aal !== "aal2") throw new ApprovalError("mfa_required");
  if (owner.orgId !== orgId) throw new ApprovalError("wrong_org");
  if (!(await d.store.isOwner(orgId, owner.userId))) throw new ApprovalError("not_owner");
}

export function verifyIntegrity(secret: string, a: ApprovalRow): boolean {
  if (payloadHash(a.payload) !== a.payloadHash) return false;
  return safeEqualHex(sign(secret, a), a.signature);
}

export async function decide(d: ApprovalDeps, owner: OwnerSession, approvalId: string, decision: "approve" | "reject"): Promise<ApprovalRow> {
  const a = await d.store.getApproval(approvalId);
  if (!a) throw new ApprovalError("not_found");
  await assertOwner(d, owner, a.orgId);
  const now = nowOf(d);
  if (a.status === "pending" && new Date(a.expiresAt) <= now) {
    await d.store.transitionApproval(a.id, "pending", "expired");
    await writeAudit(d.store, a.orgId, `owner:${owner.userId}`, "approval.expired", a.id);
    throw new ApprovalError("expired");
  }
  if (a.status !== "pending") throw new ApprovalError(`not_pending:${a.status}`);
  if (decision === "approve") {
    if (await isStopped(d.store, a.orgId, d.envSource)) throw new ApprovalError("stopped");
    if (!verifyIntegrity(d.secret, a)) {
      await writeAudit(d.store, a.orgId, `owner:${owner.userId}`, "approval.integrity_failed", a.id);
      throw new ApprovalError("integrity_failed");
    }
  }
  const to = decision === "approve" ? "approved" : "rejected";
  const ok = await d.store.transitionApproval(a.id, "pending", to, { decidedBy: owner.userId, decidedAt: now.toISOString() });
  if (!ok) throw new ApprovalError("state_changed");
  await d.store.addApprovalEvent({ id: randomUUID(), approvalId: a.id, type: to, actor: `owner:${owner.userId}`, at: now.toISOString(), detail: { payloadHash: a.payloadHash } });
  await writeAudit(d.store, a.orgId, `owner:${owner.userId}`, `approval.${to}`, a.id, { payloadHash: a.payloadHash });
  return (await d.store.getApproval(a.id))!;
}
