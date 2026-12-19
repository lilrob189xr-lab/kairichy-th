import type { AgentRow, ApprovalEventRow, ApprovalRow, AuditRow, ExecLogRow, JobRow, MemoryRow, RunRow, TaskRow, AgentKey } from "../core/types";

/**
 * Persistence boundary. Two implementations: MemoryStore (unit tests) and SupabaseStore (service role, server only).
 * All consequential state transitions are single store calls so they can be atomic in SQL.
 */
export interface Store {
  // settings
  getSetting(orgId: string, key: string): Promise<unknown | undefined>;
  setSetting(orgId: string, key: string, value: unknown): Promise<void>;
  // owners
  isOwner(orgId: string, userId: string): Promise<boolean>;
  // agents
  listAgents(orgId: string): Promise<AgentRow[]>;
  getAgent(orgId: string, key: AgentKey): Promise<AgentRow | undefined>;
  upsertAgent(a: AgentRow): Promise<void>;
  // tasks and runs
  insertTask(t: TaskRow): Promise<void>;
  getTask(id: string): Promise<TaskRow | undefined>;
  listTasks(orgId: string): Promise<TaskRow[]>;
  updateTaskStatus(id: string, status: TaskRow["status"]): Promise<void>;
  insertRun(r: RunRow): Promise<void>;
  // memory
  insertMemory(m: MemoryRow): Promise<void>;
  listMemory(orgId: string, agentKey: AgentKey | null, nowIso: string): Promise<MemoryRow[]>;
  // approvals
  insertApproval(a: ApprovalRow): Promise<void>;
  getApproval(id: string): Promise<ApprovalRow | undefined>;
  listApprovals(orgId: string): Promise<ApprovalRow[]>;
  /** Compare-and-set on status. Returns false if the current status was not `from`. */
  transitionApproval(id: string, from: ApprovalRow["status"], to: ApprovalRow["status"], patch?: Partial<ApprovalRow>): Promise<boolean>;
  addApprovalEvent(e: ApprovalEventRow): Promise<void>;
  // execution
  /** Insert-if-absent keyed by idempotencyKey. `created=false` means another executor already claimed it. */
  claimJob(j: JobRow): Promise<{ job: JobRow; created: boolean }>;
  finishJob(id: string, status: JobRow["status"], result: unknown, error: string | null): Promise<void>;
  addExecLog(l: ExecLogRow): Promise<void>;
  // audit (append only, hash chained per org)
  appendAudit(orgId: string, build: (prevHash: string, seq: number) => AuditRow): Promise<AuditRow>;
  listAudit(orgId: string): Promise<AuditRow[]>;
}
