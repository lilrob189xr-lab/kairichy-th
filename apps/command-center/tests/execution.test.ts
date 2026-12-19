import { describe, expect, it } from "vitest";
import { decide } from "@/server/approvals/engine";
import { createProposal } from "@/server/approvals/engine";
import { verifyAuditChain } from "@/server/audit/audit";
import { executeApproved } from "@/server/execution/executor";
import { isStopped } from "@/server/execution/stop";
import { ORG, OWNER, fixture } from "./helpers";

async function approved(f: Awaited<ReturnType<typeof fixture>>) {
  const a = await createProposal(f.approvals, { orgId: ORG, taskId: null, agentKey: "website_seo", actionType: "noop.dry_run", payload: { x: 1 } });
  await decide(f.approvals, OWNER, a.id, "approve");
  return a;
}

describe("execution permission checks", () => {
  it("unapproved actions cannot execute", async () => {
    const f = await fixture();
    const a = await createProposal(f.approvals, { orgId: ORG, taskId: null, agentKey: "website_seo", actionType: "noop.dry_run", payload: {} });
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked", reason: "status_pending" });
    await f.store.transitionApproval(a.id, "pending", "rejected");
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked", reason: "status_rejected" });
    expect(f.store.jobs.size).toBe(0);
  });
  it("approved actions execute exactly once and write audit rows", async () => {
    const f = await fixture();
    const a = await approved(f);
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "executed", result: { dryRun: true } });
    expect((await f.store.getApproval(a.id))!.status).toBe("consumed");
    expect((await f.store.listAudit(ORG)).map((r) => r.action)).toEqual(expect.arrayContaining(["proposal.created", "approval.approved", "execution.succeeded"]));
    expect(verifyAuditChain(await f.store.listAudit(ORG))).toBeNull();
  });
  it("duplicate executions are prevented (sequential and 20 parallel)", async () => {
    const f = await fixture();
    const a = await approved(f);
    const results = await Promise.all(Array.from({ length: 20 }, () => executeApproved(f.exec, a.id)));
    expect(results.filter((r) => r.status === "executed")).toHaveLength(1);
    expect(f.store.jobs.size).toBe(1);
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked" });
  });
  it("global STOP blocks execution, even of a valid approval, via DB flag or env", async () => {
    const f = await fixture();
    const a = await approved(f);
    await f.store.setSetting(ORG, "global_stop", true);
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked", reason: "stopped" });
    await f.store.setSetting(ORG, "global_stop", false);
    expect(await executeApproved({ ...f.exec, envSource: { GLOBAL_STOP: "1" } }, a.id)).toMatchObject({ status: "blocked", reason: "stopped" });
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "executed" });
  });
  it("STOP is fail-closed when the setting cannot be read", async () => {
    const f = await fixture();
    f.store.getSetting = async () => { throw new Error("db down"); };
    expect(await isStopped(f.store, ORG, {})).toBe(true);
  });
  it("STOP blocks new approvals too", async () => {
    const f = await fixture();
    const a = await createProposal(f.approvals, { orgId: ORG, taskId: null, agentKey: "website_seo", actionType: "noop.dry_run", payload: {} });
    await f.store.setSetting(ORG, "global_stop", true);
    await expect(decide(f.approvals, OWNER, a.id, "approve")).rejects.toMatchObject({ code: "stopped" });
  });
  it("expiry is re-checked immediately before execution", async () => {
    let t = new Date("2026-01-01T00:00:00Z");
    const f = await fixture({ now: () => t });
    const a = await approved(f);
    t = new Date("2026-01-05T00:00:00Z");
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked", reason: "expired" });
  });
  it("permissions are re-checked: revoked owner, disabled agent, tampered payload", async () => {
    const f1 = await fixture(); const a1 = await approved(f1);
    f1.store.owners.clear();
    expect(await executeApproved(f1.exec, a1.id)).toMatchObject({ reason: "approver_not_owner" });
    const f2 = await fixture(); const a2 = await approved(f2);
    await f2.store.upsertAgent({ ...(await f2.store.getAgent(ORG, "website_seo"))!, enabled: false });
    expect(await executeApproved(f2.exec, a2.id)).toMatchObject({ reason: "agent_disabled" });
    const f3 = await fixture(); const a3 = await approved(f3);
    f3.store.approvals.get(a3.id)!.payload = { x: 2 };
    expect(await executeApproved(f3.exec, a3.id)).toMatchObject({ reason: "integrity_failed" });
  });
  it("a failing connector is logged, audited and not retried automatically", async () => {
    const f = await fixture(); const a = await approved(f);
    const out = await executeApproved({ ...f.exec, connectors: { "noop.dry_run": async () => { throw new Error("boom"); } } }, a.id);
    expect(out).toMatchObject({ status: "failed", error: "boom" });
    expect(f.store.logs.at(-1)).toMatchObject({ level: "error" });
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked" });
  });
  it("audit chain detects tampering", async () => {
    const f = await fixture(); await approved(f);
    const rows = await f.store.listAudit(ORG);
    expect(verifyAuditChain(rows)).toBeNull();
    f.store.audit[1]!.actor = "someone-else";
    expect(verifyAuditChain(await f.store.listAudit(ORG))).toBe(2);
  });
});
