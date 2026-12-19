import type { AgentKey, AgentRow, PermissionLevel } from "../core/types";
import type { Store } from "../store/store";

export interface AgentDefinition {
  key: AgentKey; name: string; promptId: string; permission: PermissionLevel;
  /** Registered tool names this agent may use. Phase 1 tools are internal only. */
  tools: string[]; role: string;
}

/** Phase 1: registered, read-only. No platform connectors exist. */
export const AGENT_DEFINITIONS: readonly AgentDefinition[] = [
  { key: "website_seo", name: "Website SEO Agent", promptId: "agent.website_seo.v1", permission: "read_only", tools: ["memory.read", "memory.write", "proposal.create"], role: "analyse website SEO issues and draft recommendations for kairichy.com" },
  { key: "google_business", name: "Google Business Profile Agent", promptId: "agent.google_business.v1", permission: "read_only", tools: ["memory.read", "memory.write", "proposal.create"], role: "analyse Google Business Profile quality and draft post or reply suggestions (never published by you)" },
  { key: "meta_ads", name: "Meta Ads Agent", promptId: "agent.meta_ads.v1", permission: "read_only", tools: ["memory.read", "memory.write", "proposal.create"], role: "analyse Meta advertising performance and recommend changes (you can never change budgets or campaigns)" },
  { key: "google_ads", name: "Google Ads Agent", promptId: "agent.google_ads.v1", permission: "read_only", tools: ["memory.read", "memory.write", "proposal.create"], role: "analyse Google Ads performance and recommend changes (you can never change budgets or campaigns)" },
] as const;

export function getDefinition(key: AgentKey): AgentDefinition | undefined {
  return AGENT_DEFINITIONS.find((d) => d.key === key);
}

/** Idempotent: makes sure all four agents exist for an org. Never raises a permission above read_only. */
export async function registerAgents(store: Store, orgId: string, newId: () => string): Promise<AgentRow[]> {
  for (const d of AGENT_DEFINITIONS) {
    const existing = await store.getAgent(orgId, d.key);
    const row: AgentRow = { id: existing?.id ?? newId(), orgId, key: d.key, name: d.name, permission: existing?.permission ?? d.permission, enabled: existing?.enabled ?? true };
    await store.upsertAgent(row);
  }
  return store.listAgents(orgId);
}
