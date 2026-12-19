import type { AgentRow } from "./types";

/**
 * Hard-deny list. These actions can never be proposed, approved or executed in any phase by any agent.
 * It is code, not data: no database row or approval can lift it. (Directive: no autonomous budget,
 * campaign, publishing, business-data or production-website changes.)
 */
const FORBIDDEN_PREFIXES = [
  "ads.budget.", "ads.campaign.", "meta.budget.", "meta.campaign.", "google_ads.budget.", "google_ads.campaign.",
  "content.publish", "website.", "business_profile.", "review.reply", "db.production.",
];

export function isForbiddenAction(actionType: string): boolean {
  const a = actionType.toLowerCase();
  return FORBIDDEN_PREFIXES.some((p) => a === p.replace(/\.$/, "") || a.startsWith(p));
}

/** Action types that Phase 1 can carry through the pipeline. Only the dry-run connector exists. */
export const PHASE1_ACTIONS = ["noop.dry_run", "report.draft", "task.create_followup"] as const;
export type Phase1Action = (typeof PHASE1_ACTIONS)[number];

export function isPhase1Action(actionType: string): actionType is Phase1Action {
  return (PHASE1_ACTIONS as readonly string[]).includes(actionType);
}

export interface PolicyDecision { allowed: boolean; reason: string }

/** Re-evaluated at proposal time AND immediately before execution. */
export function checkAgentMayPropose(agent: AgentRow | undefined, actionType: string): PolicyDecision {
  if (!agent) return { allowed: false, reason: "unknown_agent" };
  if (!agent.enabled) return { allowed: false, reason: "agent_disabled" };
  if (isForbiddenAction(actionType)) return { allowed: false, reason: "forbidden_action" };
  if (!isPhase1Action(actionType)) return { allowed: false, reason: "action_not_registered" };
  if (agent.permission === "read_only" && actionType !== "report.draft" && actionType !== "noop.dry_run") {
    return { allowed: false, reason: "agent_read_only" };
  }
  return { allowed: true, reason: "ok" };
}
