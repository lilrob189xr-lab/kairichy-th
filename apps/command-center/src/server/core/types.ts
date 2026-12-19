export type PermissionLevel = "read_only" | "propose";

export type TaskStatus = "queued" | "running" | "awaiting_approval" | "completed" | "failed" | "cancelled";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired" | "superseded" | "consumed";
export type JobStatus = "pending" | "running" | "succeeded" | "failed" | "blocked";

export type AgentKey = "website_seo" | "google_business" | "meta_ads" | "google_ads";

export interface AgentRow { id: string; orgId: string; key: AgentKey; name: string; permission: PermissionLevel; enabled: boolean }
export interface TaskRow { id: string; orgId: string; agentKey: AgentKey; title: string; input: string; status: TaskStatus; createdBy: string; createdAt: string }
export interface RunRow { id: string; taskId: string; promptId: string; promptHash: string; model: string; status: "ok" | "failed"; inputTokens: number; outputTokens: number; error: string | null; output: unknown }
export interface MemoryRow { id: string; orgId: string; agentKey: AgentKey | null; kind: string; content: string; trust: "owner" | "system" | "untrusted_external"; source: string; expiresAt: string | null; createdAt: string }

export interface ApprovalRow {
  id: string; orgId: string; taskId: string | null; agentKey: AgentKey; actionType: string;
  payload: unknown; payloadHash: string; signature: string; status: ApprovalStatus;
  expiresAt: string; createdAt: string; decidedBy: string | null; decidedAt: string | null; consumedAt: string | null; supersededBy: string | null;
}
export interface ApprovalEventRow { id: string; approvalId: string; type: string; actor: string; at: string; detail: unknown }

export interface JobRow { id: string; approvalId: string; orgId: string; idempotencyKey: string; status: JobStatus; result: unknown; error: string | null; createdAt: string }
export interface ExecLogRow { id: string; jobId: string; level: "info" | "warn" | "error"; message: string; at: string }

export interface AuditRow { id: string; orgId: string; seq: number; actor: string; action: string; target: string | null; detail: unknown; at: string; prevHash: string; rowHash: string }

/** Identity of a verified human owner. Only produced by the auth layer after aal2 + allowlist check. */
export interface OwnerSession { userId: string; orgId: string; aal: "aal2" }
