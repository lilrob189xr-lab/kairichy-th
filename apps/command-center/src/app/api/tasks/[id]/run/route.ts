import { NextResponse } from "next/server";
import { loadEnv } from "@/server/config/env";
import { ownerOrError } from "@/server/http/guard";
import { runTask } from "@/server/orchestrator/orchestrator";
import { getApprovalDeps, getLlm, getStore } from "@/server/runtime";

export const maxDuration = 120;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await ownerOrError(req); if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const task = await getStore().getTask(id);
  if (!task || task.orgId !== a.owner.orgId) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const out = await runTask({ store: getStore(), llm: getLlm(), approvals: getApprovalDeps(), dailyTokenCap: loadEnv().DAILY_TOKEN_CAP }, id);
  return NextResponse.json(out, { status: out.status === "failed" ? 502 : 200 });
}
