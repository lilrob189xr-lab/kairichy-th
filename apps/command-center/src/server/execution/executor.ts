import { randomUUID } from "node:crypto";
import { sha256 } from "../core/canonical";
import { checkAgentMayPropose } from "../core/policy";
import type { ApprovalRow, JobRow } from "../core/types";
import { verifyIntegrity } from "../approvals/engine";
import { writeAudit } from "../audit/audit";
import type { Store } from "../store/store";
import { isStopped } from "./stop";
import { log } from "../monitoring/logger";

export interface ExecDeps { store: Store; secret: string; now?: () => Date; envSource?: Record<string, string | undefined>; connectors?: Connectors }
export type ConnectorCtx = { store: Store; approval: ApprovalRow };
export type Connectors = Record<string, (ctx: ConnectorCtx) => Promise<unknown>>;

/** Phase 1 connectors have NO external effect. Real platform connectors do not exist yet. */
export const phase1Connectors: Connectors = {
  "noop.dry_run": async () => ({ dryRun: true }),
  "report.draft": async ({ approval }) => ({ draftStored: true, bytes: JSON.stringify(approval.payload).length }),
  "task.create_followup": async ({ store, approval }) => {
    const p = approval.payload as { title?: string; input?: string };
    const id = randomUUID();
    await store.insertTask({ id, orgId: approval.orgId, agentKey: approval.agentKey, title: String(p.title ?? "Follow-up").slice(0, 200), input: String(p.input ?? "").slice(0, 4000), status: "queued", createdBy: `approval:${approval.id}`, createdAt: new Date().toISOString() });
    return { taskId: id };
  },
};

export type ExecOutcome =
  | { status: "executed"; jobId: string; result: unknown }
  | { status: "blocked"; reason: string }
  | { status: "duplicate"; jobId: string }
  | { status: "failed"; jobId: string; error: string };

async function block(d: ExecDeps, orgId: string, approvalId: string, reason: string): Promise<ExecOutcome> {
  await writeAudit(d.store, orgId, "executor", "execution.blocked", approvalId, { reason });
  log("warn", "execution.blocked", { approvalId, reason });
  return { status: "blocked", reason };
}

/**
 * Executes one approved action. Every check is re-done here, at the last moment, from the database:
 * stop switch, status, expiry, payload hash + signature, approver still an owner, agent policy.
 */
export async function executeApproved(d: ExecDeps, approvalId: string): Promise<ExecOutcome> {
  const now = (d.now ? d.now() : new Date());
  const a = await d.store.getApproval(approvalId);
  if (!a) return { status: "blocked", reason: "not_found" };
  if (await isStopped(d.store, a.orgId, d.envSource)) return block(d, a.orgId, a.id, "stopped");
  if (a.status !== "approved") return block(d, a.orgId, a.id, `status_${a.status}`);
  if (new Date(a.expiresAt) <= now) {
    await d.store.transitionApproval(a.id, "approved", "expired");
    return block(d, a.orgId, a.id, "expired");
  }
  if (!verifyIntegrity(d.secret, a)) return block(d, a.orgId, a.id, "integrity_failed");
  if (!a.decidedBy || !(await d.store.isOwner(a.orgId, a.decidedBy))) return block(d, a.orgId, a.id, "approver_not_owner");
  const policy = checkAgentMayPropose(await d.store.getAgent(a.orgId, a.agentKey), a.actionType);
  if (!policy.allowed) return block(d, a.orgId, a.id, policy.reason);
  const connector = (d.connectors ?? phase1Connectors)[a.actionType];
  if (!connector) return block(d, a.orgId, a.id, "no_connector");

  const key = sha256(`${a.id}:${a.payloadHash}`);
  const { job, created } = await d.store.claimJob({ id: randomUUID(), approvalId: a.id, orgId: a.orgId, idempotencyKey: key, status: "running", result: null, error: null, createdAt: now.toISOString() } satisfies JobRow);
  if (!created) {
    await writeAudit(d.store, a.orgId, "executor", "execution.duplicate_blocked", a.id, { jobId: job.id });
    return { status: "duplicate", jobId: job.id };
  }
  // single use: consume the approval; if someone else did, we are not allowed to run
  const consumed = await d.store.transitionApproval(a.id, "approved", "consumed", { consumedAt: now.toISOString() });
  if (!consumed) {
    await d.store.finishJob(job.id, "blocked", null, "approval_not_approved");
    return block(d, a.orgId, a.id, "not_consumable");
  }
  // last-moment stop re-check, after claiming and before any effect
  if (await isStopped(d.store, a.orgId, d.envSource)) {
    await d.store.finishJob(job.id, "blocked", null, "stopped");
    return block(d, a.orgId, a.id, "stopped");
  }
  try {
    const result = await connector({ store: d.store, approval: a });
    await d.store.finishJob(job.id, "succeeded", result, null);
    await d.store.addExecLog({ id: randomUUID(), jobId: job.id, level: "info", message: `executed ${a.actionType}`, at: now.toISOString() });
    await writeAudit(d.store, a.orgId, "executor", "execution.succeeded", a.id, { jobId: job.id, actionType: a.actionType });
    return { status: "executed", jobId: job.id, result };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await d.store.finishJob(job.id, "failed", null, error);
    await d.store.addExecLog({ id: randomUUID(), jobId: job.id, level: "error", message: error, at: now.toISOString() });
    await writeAudit(d.store, a.orgId, "executor", "execution.failed", a.id, { jobId: job.id, error });
    log("error", "execution.failed", { approvalId: a.id, error });
    return { status: "failed", jobId: job.id, error };
  }
}
