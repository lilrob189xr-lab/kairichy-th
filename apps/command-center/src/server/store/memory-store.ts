import type { AgentKey, AgentRow, ApprovalEventRow, ApprovalRow, AuditRow, ExecLogRow, JobRow, MemoryRow, RunRow, TaskRow } from "../core/types";
import type { Store } from "./store";

/** In-memory Store for unit tests and local dev. Mirrors the SQL semantics (unique keys, compare-and-set). */
export class MemoryStore implements Store {
  settings = new Map<string, unknown>();
  owners = new Set<string>();
  agents = new Map<string, AgentRow>();
  tasks = new Map<string, TaskRow>();
  runs: RunRow[] = [];
  memory: MemoryRow[] = [];
  approvals = new Map<string, ApprovalRow>();
  events: ApprovalEventRow[] = [];
  jobs = new Map<string, JobRow>();
  jobsByKey = new Map<string, string>();
  logs: ExecLogRow[] = [];
  audit: AuditRow[] = [];

  addOwner(orgId: string, userId: string) { this.owners.add(`${orgId}:${userId}`); }

  async getSetting(orgId: string, key: string) { return this.settings.get(`${orgId}:${key}`); }
  async setSetting(orgId: string, key: string, value: unknown) { this.settings.set(`${orgId}:${key}`, value); }
  async isOwner(orgId: string, userId: string) { return this.owners.has(`${orgId}:${userId}`); }

  async listAgents(orgId: string) { return [...this.agents.values()].filter((a) => a.orgId === orgId); }
  async getAgent(orgId: string, key: AgentKey) { return this.agents.get(`${orgId}:${key}`); }
  async upsertAgent(a: AgentRow) { this.agents.set(`${a.orgId}:${a.key}`, { ...a }); }

  async insertTask(t: TaskRow) { this.tasks.set(t.id, { ...t }); }
  async getTask(id: string) { const t = this.tasks.get(id); return t && { ...t }; }
  async listTasks(orgId: string) { return [...this.tasks.values()].filter((t) => t.orgId === orgId); }
  async updateTaskStatus(id: string, status: TaskRow["status"]) { const t = this.tasks.get(id); if (t) t.status = status; }
  async insertRun(r: RunRow) { this.runs.push({ ...r }); }

  async insertMemory(m: MemoryRow) { this.memory.push({ ...m }); }
  async listMemory(orgId: string, agentKey: AgentKey | null, nowIso: string) {
    return this.memory.filter((m) => m.orgId === orgId && (m.agentKey === null || m.agentKey === agentKey) && (!m.expiresAt || m.expiresAt > nowIso));
  }

  async insertApproval(a: ApprovalRow) { this.approvals.set(a.id, structuredClone(a)); }
  async getApproval(id: string) { const a = this.approvals.get(id); return a && structuredClone(a); }
  async listApprovals(orgId: string) { return [...this.approvals.values()].filter((a) => a.orgId === orgId).map((a) => structuredClone(a)); }
  async transitionApproval(id: string, from: ApprovalRow["status"], to: ApprovalRow["status"], patch: Partial<ApprovalRow> = {}) {
    const a = this.approvals.get(id);
    if (!a || a.status !== from) return false;
    // payload, hash, signature are immutable once created
    const { payload: _p, payloadHash: _h, signature: _s, id: _i, ...safe } = patch;
    void _p; void _h; void _s; void _i;
    Object.assign(a, safe, { status: to });
    return true;
  }
  async addApprovalEvent(e: ApprovalEventRow) { this.events.push({ ...e }); }

  async claimJob(j: JobRow) {
    const existingId = this.jobsByKey.get(j.idempotencyKey);
    if (existingId) return { job: { ...this.jobs.get(existingId)! }, created: false };
    this.jobs.set(j.id, { ...j });
    this.jobsByKey.set(j.idempotencyKey, j.id);
    return { job: { ...j }, created: true };
  }
  async finishJob(id: string, status: JobRow["status"], result: unknown, error: string | null) {
    const j = this.jobs.get(id); if (j) Object.assign(j, { status, result, error });
  }
  async addExecLog(l: ExecLogRow) { this.logs.push({ ...l }); }

  async appendAudit(orgId: string, build: (prevHash: string, seq: number) => AuditRow) {
    const mine = this.audit.filter((r) => r.orgId === orgId);
    const last = mine[mine.length - 1];
    const row = build(last?.rowHash ?? "GENESIS", (last?.seq ?? 0) + 1);
    this.audit.push(row);
    return row;
  }
  async listAudit(orgId: string) { return this.audit.filter((r) => r.orgId === orgId).map((r) => ({ ...r })); }
}
