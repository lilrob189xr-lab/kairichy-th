import { Shell, requireOwnerPage } from "@/components/Shell";
import { verifyAuditChain } from "@/server/audit/audit";
import { getStore } from "@/server/runtime";

export const dynamic = "force-dynamic";

export default async function Audit() {
  const { owner, stopped } = await requireOwnerPage();
  const rows = await getStore().listAudit(owner.orgId);
  const broken = verifyAuditChain(rows);
  return (
    <Shell stopped={stopped}>
      <h1>Audit log</h1>
      <p className={broken ? "err" : "muted"}>{broken ? `Hash chain broken at record ${broken}` : "Hash chain verified."}</p>
      <div className="card scroll"><table><thead><tr><th>#</th><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead><tbody>
        {[...rows].reverse().map((r) => (<tr key={r.id}><td>{r.seq}</td><td>{new Date(r.at).toLocaleString("en-GB")}</td><td>{r.actor}</td><td>{r.action}</td><td>{r.target?.slice(0, 8)}</td></tr>))}
      </tbody></table></div>
    </Shell>
  );
}
