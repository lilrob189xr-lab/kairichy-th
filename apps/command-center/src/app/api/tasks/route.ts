import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { writeAudit } from "@/server/audit/audit";
import { ownerOrError } from "@/server/http/guard";
import { getStore } from "@/server/runtime";

const body = z.object({ agentKey: z.enum(["website_seo", "google_business", "meta_ads", "google_ads"]), title: z.string().trim().min(1).max(200), input: z.string().max(4000).default("") }).strict();

export async function POST(req: Request) {
  const a = await ownerOrError(req); if ("error" in a) return a.error;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const store = getStore();
  const id = randomUUID();
  await store.insertTask({ id, orgId: a.owner.orgId, agentKey: parsed.data.agentKey, title: parsed.data.title, input: parsed.data.input, status: "queued", createdBy: `owner:${a.owner.userId}`, createdAt: new Date().toISOString() });
  await writeAudit(store, a.owner.orgId, `owner:${a.owner.userId}`, "task.created", id, { agentKey: parsed.data.agentKey });
  return NextResponse.json({ id }, { status: 201 });
}
