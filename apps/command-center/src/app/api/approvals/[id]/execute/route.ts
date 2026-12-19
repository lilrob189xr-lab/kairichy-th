import { NextResponse } from "next/server";
import { loadEnv } from "@/server/config/env";
import { executeApproved } from "@/server/execution/executor";
import { ownerOrError } from "@/server/http/guard";
import { getStore } from "@/server/runtime";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await ownerOrError(req); if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const ap = await getStore().getApproval(id);
  if (!ap || ap.orgId !== a.owner.orgId) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const out = await executeApproved({ store: getStore(), secret: loadEnv().APPROVAL_SECRET }, id);
  return NextResponse.json(out, { status: out.status === "executed" || out.status === "duplicate" ? 200 : 409 });
}
