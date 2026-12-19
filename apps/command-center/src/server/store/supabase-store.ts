import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AgentKey, AgentRow, ApprovalEventRow, ApprovalRow, AuditRow, ExecLogRow, JobRow, MemoryRow, RunRow, TaskRow } from "../core/types";
import type { Store } from "./store";

type Row = Record<string, unknown>;
const must = <T,>(r: { data: T | null; error: { message: string; code?: string } | null }, what: string): T => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data as T;
};

const toTask = (r: Row): TaskRow => ({ id: r.id as string, orgId: r.org_id as string, agentKey: r.agent_key as AgentKey, title: r.title as string, input: r.input as string, status: r.status as TaskRow["status"], createdBy: r.created_by as string, createdAt: r.created_at as string });
const toApproval = (r: Row): ApprovalRow => ({ id: r.id as string, orgId: r.org_id as string, taskId: (r.task_id as string) ?? null, agentKey: r.agent_key as AgentKey, actionType: r.action_type as string, payload: r.payload, payloadHash: r.payload_hash as string, signature: r.signature as string, status: r.status as ApprovalRow["status"], expiresAt: r.expires_at as string, createdAt: r.created_at as string, decidedBy: (r.decided_by as string) ?? null, decidedAt: (r.decided_at as string) ?? null, consumedAt: (r.consumed_at as string) ?? null, supersededBy: (r.superseded_by as string) ?? null });
const toJob = (r: Row): JobRow => ({ id: r.id as string, approvalId: r.approval_id as string, orgId: r.org_id as string, idempotencyKey: r.idempotency_key as string, status: r.status as JobRow["status"], result: r.result, error: (r.error as string) ?? null, createdAt: r.created_at as string });
const toAudit = (r: Row): AuditRow => ({ id: r.id as string, orgId: r.org_id as string, seq: Number(r.seq), actor: r.actor as string, action: r.action as string, target: (r.target as string) ?? null, detail: r.detail, at: r.at as string, prevHash: r.prev_hash as string, rowHash: r.row_hash as string });

/** Service-role store. Server only (`server-only` import fails the build if it reaches a client bundle). */
export class SupabaseStore implements Store {
  private db: SupabaseClient;
  constructor(url: string, serviceRoleKey: string) { this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } }); }

  async getSetting(orgId: string, key: string) {
    const r = must(await this.db.from("system_settings").select("value").eq("org_id", orgId).eq("key", key).maybeSingle(), "getSetting");
    return (r as Row | null)?.value;
  }
  async setSetting(orgId: string, key: string, value: unknown) {
    must(await this.db.from("system_settings").upsert({ org_id: orgId, key, value }, { onConflict: "org_id,key" }), "setSetting");
  }
  async findOrgForOwner(userId: string): Promise<string | null> {
    const r = must(await this.db.from("org_owners").select("org_id").eq("user_id", userId).limit(1), "findOrgForOwner") as Row[];
    return (r[0]?.org_id as string) ?? null;
  }
  async isOwner(orgId: string, userId: string) {
    const r = must(await this.db.from("org_owners").select("user_id").eq("org_id", orgId).eq("user_id", userId).maybeSingle(), "isOwner");
    return !!r;
  }
  async listAgents(orgId: string) {
    return (must(await this.db.from("agents").select("*").eq("org_id", orgId), "listAgents") as Row[]).map((r) => ({ id: r.id as string, orgId, key: r.key as AgentKey, name: r.name as string, permission: r.permission as AgentRow["permission"], enabled: r.enabled as boolean }));
  }
  async getAgent(orgId: string, key: AgentKey) { return (await this.listAgents(orgId)).find((a) => a.key === key); }
  async upsertAgent(a: AgentRow) {
    must(await this.db.from("agents").upsert({ id: a.id, org_id: a.orgId, key: a.key, name: a.name, permission: a.permission, enabled: a.enabled }, { onConflict: "org_id,key" }), "upsertAgent");
  }
  async insertTask(t: TaskRow) { must(await this.db.from("ai_tasks").insert({ id: t.id, org_id: t.orgId, agent_key: t.agentKey, title: t.title, input: t.input, status: t.status, created_by: t.createdBy }), "insertTask"); }
  async getTask(id: string) { const r = must(await this.db.from("ai_tasks").select("*").eq("id", id).maybeSingle(), "getTask") as Row | null; return r ? toTask(r) : undefined; }
  async listTasks(orgId: string) { return (must(await this.db.from("ai_tasks").select("*").eq("org_id", orgId).order("created_at", { ascending: false }).limit(200), "listTasks") as Row[]).map(toTask); }
  async updateTaskStatus(id: string, status: TaskRow["status"]) { must(await this.db.from("ai_tasks").update({ status }).eq("id", id), "updateTaskStatus"); }
  async insertRun(r: RunRow) {
    const t = await this.getTask(r.taskId);
    must(await this.db.from("ai_runs").insert({ id: r.id, org_id: t?.orgId, task_id: r.taskId, prompt_id: r.promptId, prompt_hash: r.promptHash, model: r.model, status: r.status, input_tokens: r.inputTokens, output_tokens: r.outputTokens, error: r.error, output: r.output }), "insertRun");
  }
  async insertMemory(m: MemoryRow) { must(await this.db.from("ai_memory").insert({ id: m.id, org_id: m.orgId, agent_key: m.agentKey, kind: m.kind, content: m.content, trust: m.trust, source: m.source, expires_at: m.expiresAt }), "insertMemory"); }
  async listMemory(orgId: string, agentKey: AgentKey | null, nowIso: string) {
    const rows = must(await this.db.from("ai_memory").select("*").eq("org_id", orgId).or(`expires_at.is.null,expires_at.gt.${nowIso}`).order("created_at", { ascending: false }).limit(50), "listMemory") as Row[];
    return rows.filter((r) => r.agent_key === null || r.agent_key === agentKey).map((r) => ({ id: r.id as string, orgId, agentKey: (r.agent_key as AgentKey) ?? null, kind: r.kind as string, content: r.content as string, trust: r.trust as MemoryRow["trust"], source: r.source as string, expiresAt: (r.expires_at as string) ?? null, createdAt: r.created_at as string }));
  }
  async insertApproval(a: ApprovalRow) {
    must(await this.db.from("approval_requests").insert({ id: a.id, org_id: a.orgId, task_id: a.taskId, agent_key: a.agentKey, action_type: a.actionType, payload: a.payload, payload_hash: a.payloadHash, signature: a.signature, status: a.status, expires_at: a.expiresAt }), "insertApproval");
  }
  async getApproval(id: string) { const r = must(await this.db.from("approval_requests").select("*").eq("id", id).maybeSingle(), "getApproval") as Row | null; return r ? toApproval(r) : undefined; }
  async listApprovals(orgId: string) { return (must(await this.db.from("approval_requests").select("*").eq("org_id", orgId).order("created_at", { ascending: false }).limit(200), "listApprovals") as Row[]).map(toApproval); }
  async transitionApproval(id: string, from: ApprovalRow["status"], to: ApprovalRow["status"], patch: Partial<ApprovalRow> = {}) {
    const cols: Row = { status: to };
    if (patch.decidedBy !== undefined) cols.decided_by = patch.decidedBy;
    if (patch.decidedAt !== undefined) cols.decided_at = patch.decidedAt;
    if (patch.consumedAt !== undefined) cols.consumed_at = patch.consumedAt;
    if (patch.supersededBy !== undefined) cols.superseded_by = patch.supersededBy;
    const r = must(await this.db.from("approval_requests").update(cols).eq("id", id).eq("status", from).select("id"), "transitionApproval") as Row[];
    return r.length === 1; // compare-and-set: the WHERE status = from makes this atomic
  }
  async addApprovalEvent(e: ApprovalEventRow) {
    const a = await this.getApproval(e.approvalId);
    must(await this.db.from("approval_events").insert({ id: e.id, org_id: a?.orgId, approval_id: e.approvalId, type: e.type, actor: e.actor, detail: e.detail, at: e.at }), "addApprovalEvent");
  }
  async claimJob(j: JobRow) {
    const ins = await this.db.from("execution_jobs").insert({ id: j.id, org_id: j.orgId, approval_id: j.approvalId, idempotency_key: j.idempotencyKey, status: j.status }).select("*").single();
    if (!ins.error) return { job: toJob(ins.data as Row), created: true };
    if (ins.error.code !== "23505") throw new Error(`claimJob: ${ins.error.message}`);
    const ex = must(await this.db.from("execution_jobs").select("*").eq("idempotency_key", j.idempotencyKey).maybeSingle(), "claimJob.lookup") as Row | null;
    if (ex) return { job: toJob(ex), created: false };
    const byApproval = must(await this.db.from("execution_jobs").select("*").eq("approval_id", j.approvalId).maybeSingle(), "claimJob.lookup2") as Row | null;
    if (!byApproval) throw new Error("claimJob: conflict but no existing job");
    return { job: toJob(byApproval), created: false };
  }
  async finishJob(id: string, status: JobRow["status"], result: unknown, error: string | null) { must(await this.db.from("execution_jobs").update({ status, result, error }).eq("id", id), "finishJob"); }
  async addExecLog(l: ExecLogRow) {
    const j = must(await this.db.from("execution_jobs").select("org_id").eq("id", l.jobId).single(), "addExecLog.job") as Row;
    must(await this.db.from("execution_logs").insert({ id: l.id, org_id: j.org_id, job_id: l.jobId, level: l.level, message: l.message, at: l.at }), "addExecLog");
  }
  async appendAudit(orgId: string, build: (prevHash: string, seq: number) => AuditRow) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const last = must(await this.db.from("audit_logs").select("seq,row_hash").eq("org_id", orgId).order("seq", { ascending: false }).limit(1), "appendAudit.last") as Row[];
      const row = build((last[0]?.row_hash as string) ?? "GENESIS", Number(last[0]?.seq ?? 0) + 1);
      const ins = await this.db.from("audit_logs").insert({ id: row.id, org_id: row.orgId, seq: row.seq, actor: row.actor, action: row.action, target: row.target, detail: row.detail, at: row.at, prev_hash: row.prevHash, row_hash: row.rowHash });
      if (!ins.error) return row;
      if (!/duplicate|audit chain/i.test(ins.error.message)) throw new Error(`appendAudit: ${ins.error.message}`);
    }
    throw new Error("appendAudit: could not append after retries");
  }
  async listAudit(orgId: string) { return (must(await this.db.from("audit_logs").select("*").eq("org_id", orgId).order("seq", { ascending: true }).limit(500), "listAudit") as Row[]).map(toAudit); }
}
