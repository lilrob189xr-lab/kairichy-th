export type ToolRisk = "read" | "propose";
export interface ToolDef { name: string; risk: ToolRisk; description: string }

/** Phase 1 tools are internal. There is deliberately no network, file or database-write tool. */
export const TOOLS: readonly ToolDef[] = [
  { name: "memory.read", risk: "read", description: "Read stored memory entries for the agent" },
  { name: "memory.write", risk: "propose", description: "Store a memory entry (trust level is assigned by the system, never by the model)" },
  { name: "proposal.create", risk: "propose", description: "File a proposal for owner approval; grants no permission" },
];

export const toolNames = () => TOOLS.map((t) => t.name);
export function assertToolsRegistered(names: string[]): void {
  const known = new Set(toolNames());
  const bad = names.filter((n) => !known.has(n));
  if (bad.length) throw new Error(`Unregistered tools: ${bad.join(", ")}`);
}
