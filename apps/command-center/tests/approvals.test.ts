import { describe, expect, it } from "vitest";
import { ApprovalError, createProposal, decide, reviseProposal, verifyIntegrity } from "@/server/approvals/engine";
import { executeApproved } from "@/server/execution/executor";
import { ORG, OWNER, fixture } from "./helpers";

const propose = (f: Awaited<ReturnType<typeof fixture>>, over: Partial<Parameters<typeof createProposal>[1]> = {}) =>
  createProposal(f.approvals, { orgId: ORG, taskId: null, agentKey: "website_seo", actionType: "noop.dry_run", payload: { a: 1 }, ...over });

describe("approval security", () => {
  it("rejects forbidden actions for every agent, in every spelling", async () => {
    const f = await fixture();
    for (const a of ["ads.budget.increase", "meta.campaign.pause", "google_ads.budget.set", "content.publish", "website.deploy", "business_profile.update", "review.reply", "db.production.write", "ADS.BUDGET.X"]) {
      await expect(propose(f, { actionType: a, agentKey: "meta_ads" })).rejects.toMatchObject({ code: "forbidden_action" });
    }
    expect([...f.store.approvals.values()]).toHaveLength(0);
  });
  it("rejects unregistered action types and unknown agents", async () => {
    const f = await fixture();
    await expect(propose(f, { actionType: "email.send" })).rejects.toMatchObject({ code: "action_not_registered" });
    await expect(propose(f, { agentKey: "nope" as never })).rejects.toMatchObject({ code: "unknown_agent" });
  });
  it("read-only agents cannot propose task creation", async () => {
    const f = await fixture();
    await expect(propose(f, { actionType: "task.create_followup" })).rejects.toMatchObject({ code: "agent_read_only" });
  });
  it("only an aal2 owner of the same org can decide", async () => {
    const f = await fixture();
    const a = await propose(f);
    await expect(decide(f.approvals, { ...OWNER, aal: "aal1" as never }, a.id, "approve")).rejects.toMatchObject({ code: "mfa_required" });
    await expect(decide(f.approvals, { ...OWNER, orgId: "other" }, a.id, "approve")).rejects.toMatchObject({ code: "wrong_org" });
    await expect(decide(f.approvals, { ...OWNER, userId: "stranger" }, a.id, "approve")).rejects.toMatchObject({ code: "not_owner" });
    expect((await f.store.getApproval(a.id))!.status).toBe("pending");
    const ok = await decide(f.approvals, OWNER, a.id, "approve");
    expect(ok.status).toBe("approved");
    expect(ok.decidedBy).toBe(OWNER.userId);
  });
  it("an approved request can not be decided twice", async () => {
    const f = await fixture();
    const a = await propose(f);
    await decide(f.approvals, OWNER, a.id, "approve");
    await expect(decide(f.approvals, OWNER, a.id, "reject")).rejects.toBeInstanceOf(ApprovalError);
  });
  it("expired approvals are rejected at decision time", async () => {
    let t = new Date("2026-01-01T00:00:00Z");
    const f = await fixture({ now: () => t });
    const a = await propose(f);
    t = new Date("2026-01-03T00:00:00Z");
    await expect(decide(f.approvals, OWNER, a.id, "approve")).rejects.toMatchObject({ code: "expired" });
    expect((await f.store.getApproval(a.id))!.status).toBe("expired");
  });
  it("a tampered payload fails the integrity check and cannot be approved", async () => {
    const f = await fixture();
    const a = await propose(f);
    f.store.approvals.get(a.id)!.payload = { a: 2 };
    expect(verifyIntegrity(f.approvals.secret, (await f.store.getApproval(a.id))!)).toBe(false);
    await expect(decide(f.approvals, OWNER, a.id, "approve")).rejects.toMatchObject({ code: "integrity_failed" });
  });
  it("a forged signature (wrong secret) is detected", async () => {
    const f = await fixture();
    const a = await propose(f);
    expect(verifyIntegrity("y".repeat(40), a)).toBe(false);
  });
  it("modifying a proposal supersedes the old one and needs a new approval", async () => {
    const f = await fixture();
    const a = await propose(f);
    await decide(f.approvals, OWNER, a.id, "approve");
    const b = await reviseProposal(f.approvals, a.id, { a: 999 });
    expect((await f.store.getApproval(a.id))!.status).toBe("superseded");
    expect(b.status).toBe("pending");
    expect(await executeApproved(f.exec, a.id)).toMatchObject({ status: "blocked", reason: "status_superseded" });
    expect(await executeApproved(f.exec, b.id)).toMatchObject({ status: "blocked", reason: "status_pending" });
  });
  it("the store never lets payload/hash/signature change after creation", async () => {
    const f = await fixture();
    const a = await propose(f);
    await f.store.transitionApproval(a.id, "pending", "rejected", { payload: { evil: true }, payloadHash: "0", signature: "0" } as never);
    const after = (await f.store.getApproval(a.id))!;
    expect(after.payload).toEqual({ a: 1 });
    expect(verifyIntegrity(f.approvals.secret, after)).toBe(true);
  });
});
