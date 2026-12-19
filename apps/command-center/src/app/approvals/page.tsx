import { PostButton } from "@/components/PostButton";
import { Shell, requireOwnerPage } from "@/components/Shell";
import { getStore } from "@/server/runtime";

export const dynamic = "force-dynamic";

export default async function Approvals() {
  const { owner, stopped } = await requireOwnerPage();
  const rows = await getStore().listApprovals(owner.orgId);
  return (
    <Shell stopped={stopped}>
      <h1>Approval Center</h1>
      <p className="muted">Nothing here runs until you approve it. Approval is bound to the exact payload shown, expires, and is single-use.</p>
      <div className="stack">
        {rows.map((a) => (
          <div key={a.id} className="card stack">
            <div><span className="badge">{a.status}</span> <strong>{a.actionType}</strong> <span className="muted">from {a.agentKey}</span></div>
            <pre>{JSON.stringify(a.payload, null, 2)}</pre>
            <small className="muted">hash {a.payloadHash.slice(0, 16)}… · expires {new Date(a.expiresAt).toLocaleString("en-GB")}</small>
            <div>
              {a.status === "pending" && (<><PostButton url={`/api/approvals/${a.id}/decide`} body={{ decision: "approve" }} label="Approve" confirm="Approve exactly this payload?" /> <PostButton url={`/api/approvals/${a.id}/decide`} body={{ decision: "reject" }} label="Reject" danger /></>)}
              {a.status === "approved" && <PostButton url={`/api/approvals/${a.id}/execute`} label="Execute (dry-run connectors only)" />}
            </div>
          </div>
        ))}
        {!rows.length && <p className="muted">No approval requests.</p>}
      </div>
    </Shell>
  );
}
