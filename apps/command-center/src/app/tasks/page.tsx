import { NewTask } from "@/components/NewTask";
import { PostButton } from "@/components/PostButton";
import { Shell, requireOwnerPage } from "@/components/Shell";
import { getStore } from "@/server/runtime";

export const dynamic = "force-dynamic";

export default async function Tasks() {
  const { owner, stopped } = await requireOwnerPage();
  const tasks = await getStore().listTasks(owner.orgId);
  return (
    <Shell stopped={stopped}>
      <h1>Tasks</h1>
      <div className="grid"><NewTask />
        <div className="card scroll"><table><thead><tr><th>Title</th><th>Agent</th><th>Status</th><th /></tr></thead><tbody>
          {tasks.map((t) => (<tr key={t.id}><td>{t.title}</td><td>{t.agentKey}</td><td><span className="badge">{t.status}</span></td>
            <td>{t.status === "queued" && <PostButton url={`/api/tasks/${t.id}/run`} label="Run analysis" />}</td></tr>))}
          {!tasks.length && <tr><td colSpan={4} className="muted">No tasks yet.</td></tr>}
        </tbody></table></div></div>
    </Shell>
  );
}
