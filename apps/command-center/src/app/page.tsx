import { Shell, requireOwnerPage } from "@/components/Shell";
import { PostButton } from "@/components/PostButton";
import { getStore } from "@/server/runtime";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { owner, stopped } = await requireOwnerPage();
  const s = getStore();
  const [tasks, approvals, agents, audit] = await Promise.all([s.listTasks(owner.orgId), s.listApprovals(owner.orgId), s.listAgents(owner.orgId), s.listAudit(owner.orgId)]);
  const pending = approvals.filter((a) => a.status === "pending");
  return (
    <Shell stopped={stopped}>
      <h1>Dashboard</h1>
      <div className="grid">
        <div className="card"><h2>{pending.length}</h2><p>Approvals waiting for you</p></div>
        <div className="card"><h2>{tasks.filter((t) => t.status === "queued" || t.status === "running").length}</h2><p>Open tasks</p></div>
        <div className="card"><h2>{agents.filter((a) => a.enabled).length}/4</h2><p>Agents enabled (all read-only)</p></div>
        <div className="card"><h2>{audit.length}</h2><p>Audit records</p></div>
        <div className="card stack"><h2>Emergency stop</h2><p className="muted">{stopped ? "Engaged" : "Not engaged"}</p>
          <PostButton url="/api/stop" body={{ stopped: !stopped }} label={stopped ? "Release stop" : "STOP everything"} danger={!stopped} confirm={stopped ? "Release the emergency stop?" : "Engage the emergency stop? Runs and executions will be blocked."} /></div>
      </div>
    </Shell>
  );
}
