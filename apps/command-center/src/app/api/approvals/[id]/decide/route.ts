import { NextResponse } from "next/server";
import { z } from "zod";
import { ApprovalError, decide } from "@/server/approvals/engine";
import { ownerOrError } from "@/server/http/guard";
import { getApprovalDeps, getStore } from "@/server/runtime";

const body = z.object({ decision: z.enum(["approve", "reject"]) }).strict();

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await ownerOrError(req); if ("error" in a) return a.error;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const { id } = await ctx.params;
  const ap = await getStore().getApproval(id);
  if (!ap || ap.orgId !== a.owner.orgId) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const row = await decide(getApprovalDeps(), a.owner, id, parsed.data.decision);
    return NextResponse.json({ status: row.status });
  } catch (e) {
    if (e instanceof ApprovalError) return NextResponse.json({ error: e.code }, { status: 409 });
    throw e;
  }
}
