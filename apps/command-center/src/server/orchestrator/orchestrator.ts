import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDefinition } from "../agents/registry";
import { createProposal, type ApprovalDeps } from "../approvals/engine";
import { writeAudit } from "../audit/audit";
import { isStopped } from "../execution/stop";
import type { Llm } from "../llm/grok-client";
import { recall } from "../memory/memory";
import { log } from "../monitoring/logger";
import { buildPrompt } from "../prompts/prompts";
import type { Store } from "../store/store";

export const outputSchema = z.object({
  summary: z.string().min(1).max(4000),
  findings: z.array(z.object({ title: z.string().max(200), detail: z.string().max(2000), severity: z.enum(["info", "low", "medium", "high"]) })).max(20),
  proposals: z.array(z.object({ actionType: z.string().max(80), title: z.string().max(200), rationale: z.string().max(2000), payload: z.record(z.unknown()) })).max(5),
}).strict();
export type AgentOutput = z.infer<typeof outputSchema>;

export function parseModelOutput(text: string): AgentOutput {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return outputSchema.parse(JSON.parse(cleaned));
}

export interface OrchDeps { store: Store; llm: Llm; approvals: ApprovalDeps; dailyTokenCap: number; maxTokens?: number }
export type RunOutcome = { status: "completed"; proposalIds: string[]; rejectedProposals: { actionType: string; reason: string }[] } | { status: "failed"; reason: string } | { status: "blocked"; reason: string };

export async function runTask(d: OrchDeps, taskId: string): Promise<RunOutcome> {
  const task = await d.store.getTask(taskId);
  if (!task) return { status: "blocked", reason: "task_not_found" };
  if (await isStopped(d.store, task.orgId, d.approvals.envSource)) return { status: "blocked", reason: "stopped" };
  const agent = await d.store.getAgent(task.orgId, task.agentKey);
  const def = getDefinition(task.agentKey);
  if (!agent || !def || !agent.enabled) return { status: "blocked", reason: "agent_unavailable" };

  const day = new Date().toISOString().slice(0, 10);
  const used = Number((await d.store.getSetting(task.orgId, `tokens:${day}`)) ?? 0);
  if (used >= d.dailyTokenCap) { await writeAudit(d.store, task.orgId, "orchestrator", "run.blocked_token_cap", task.id, { used }); return { status: "blocked", reason: "daily_token_cap" }; }

  await d.store.updateTaskStatus(task.id, "running");
  const prompt = buildPrompt(def, task, await recall(d.store, task.orgId, task.agentKey));
  let text = "", inTok = 0, outTok = 0, model = "unknown";
  try {
    const r = await d.llm.chat({ system: prompt.system, user: prompt.user, maxTokens: d.maxTokens ?? 1500 });
    ({ text, inputTokens: inTok, outputTokens: outTok, model } = r);
  } catch (e) {
    const reason = e instanceof Error ? e.message : "llm_error";
    await d.store.insertRun({ id: randomUUID(), taskId: task.id, promptId: prompt.promptId, promptHash: prompt.promptHash, model, status: "failed", inputTokens: 0, outputTokens: 0, error: reason, output: null });
    await d.store.updateTaskStatus(task.id, "failed");
    await writeAudit(d.store, task.orgId, "orchestrator", "run.failed", task.id, { reason });
    log("error", "run.failed", { taskId: task.id, reason });
    return { status: "failed", reason };
  }
  await d.store.setSetting(task.orgId, `tokens:${day}`, used + inTok + outTok);

  let out: AgentOutput;
  try { out = parseModelOutput(text); } catch {
    await d.store.insertRun({ id: randomUUID(), taskId: task.id, promptId: prompt.promptId, promptHash: prompt.promptHash, model, status: "failed", inputTokens: inTok, outputTokens: outTok, error: "invalid_output", output: null });
    await d.store.updateTaskStatus(task.id, "failed");
    await writeAudit(d.store, task.orgId, "orchestrator", "run.invalid_output", task.id);
    return { status: "failed", reason: "invalid_output" };
  }
  await d.store.insertRun({ id: randomUUID(), taskId: task.id, promptId: prompt.promptId, promptHash: prompt.promptHash, model, status: "ok", inputTokens: inTok, outputTokens: outTok, error: null, output: out });

  const proposalIds: string[] = [];
  const rejectedProposals: { actionType: string; reason: string }[] = [];
  for (const p of out.proposals) {
    try {
      const a = await createProposal(d.approvals, { orgId: task.orgId, taskId: task.id, agentKey: task.agentKey, actionType: p.actionType, payload: { title: p.title, rationale: p.rationale, ...p.payload } });
      proposalIds.push(a.id);
    } catch (e) { rejectedProposals.push({ actionType: p.actionType, reason: e instanceof Error ? e.message : "rejected" }); }
  }
  await d.store.updateTaskStatus(task.id, proposalIds.length ? "awaiting_approval" : "completed");
  await writeAudit(d.store, task.orgId, "orchestrator", "run.completed", task.id, { proposals: proposalIds.length, rejected: rejectedProposals.length, tokens: inTok + outTok });
  return { status: "completed", proposalIds, rejectedProposals };
}
