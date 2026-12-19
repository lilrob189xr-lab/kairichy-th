import { Shell, requireOwnerPage } from "@/components/Shell";
import { AGENT_DEFINITIONS } from "@/server/agents/registry";
import { getStore } from "@/server/runtime";

export const dynamic = "force-dynamic";

export default async function Agents() {
  const { owner, stopped } = await requireOwnerPage();
  const rows = await getStore().listAgents(owner.orgId);
  return (
    <Shell stopped={stopped}>
      <h1>Agents</h1>
      <p className="muted">Phase 1: registered and read-only. No external platform is connected.</p>
      <div className="grid">{AGENT_DEFINITIONS.map((d) => { const r = rows.find((x) => x.key === d.key); return (
        <div key={d.key} className="card stack"><h2>{d.name}</h2><span className="badge">{r ? (r.enabled ? r.permission : "disabled") : "not registered"}</span><small className="muted">Tools: {d.tools.join(", ")}</small></div>); })}</div>
    </Shell>
  );
}
