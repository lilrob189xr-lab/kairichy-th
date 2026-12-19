import Link from "next/link";
import { redirect } from "next/navigation";
import { getOwnerSession } from "@/server/auth/owner";
import { isStopped } from "@/server/execution/stop";
import { getStore } from "@/server/runtime";
import type { OwnerSession } from "@/server/core/types";

export async function requireOwnerPage(): Promise<{ owner: OwnerSession; stopped: boolean }> {
  const owner = await getOwnerSession();
  if (!owner) redirect("/login");
  return { owner, stopped: await isStopped(getStore(), owner.orgId) };
}

export function Shell({ stopped, children }: { stopped: boolean; children: React.ReactNode }) {
  return (
    <>
      <header className="top">
        <strong>KAI RICHY Command Center</strong>
        <nav>{[["/", "Dashboard"], ["/tasks", "Tasks"], ["/approvals", "Approvals"], ["/agents", "Agents"], ["/audit", "Audit"], ["/settings", "Settings"]].map(([h, l]) => <Link key={h} href={h!}>{l}</Link>)}</nav>
      </header>
      {stopped && <div className="stopbar" role="alert">EMERGENCY STOP IS ENGAGED: nothing will run or execute.</div>}
      <main className="wrap">{children}</main>
    </>
  );
}
