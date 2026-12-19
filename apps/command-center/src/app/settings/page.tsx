import { PostButton } from "@/components/PostButton";
import { Shell, requireOwnerPage } from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const { stopped } = await requireOwnerPage();
  return (
    <Shell stopped={stopped}>
      <h1>Settings</h1>
      <div className="card stack"><h2>Emergency stop</h2>
        <p className="muted">Blocks new analysis runs, new approvals and every execution. The GLOBAL_STOP environment variable also forces a stop and overrides this switch.</p>
        <PostButton url="/api/stop" body={{ stopped: !stopped }} label={stopped ? "Release stop" : "STOP everything"} danger={!stopped} confirm="Change the emergency stop state?" /></div>
      <div className="card stack" style={{ marginTop: 16 }}><h2>Hard limits (cannot be changed here)</h2>
        <p className="muted">No agent can change ad budgets, start or pause campaigns, publish content, reply to reviews, edit business data or edit the production website. These limits are in code and in database constraints.</p></div>
    </Shell>
  );
}
