import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAudit } from "@/server/audit/audit";
import { ownerOrError } from "@/server/http/guard";
import { getStore } from "@/server/runtime";

const body = z.object({ stopped: z.boolean() }).strict();

/** Emergency STOP switch. Stopping and resuming are both audited. */
export async function POST(req: Request) {
  const a = await ownerOrError(req); if ("error" in a) return a.error;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const store = getStore();
  await store.setSetting(a.owner.orgId, "global_stop", parsed.data.stopped);
  await writeAudit(store, a.owner.orgId, `owner:${a.owner.userId}`, parsed.data.stopped ? "stop.engaged" : "stop.released", null);
  return NextResponse.json({ stopped: parsed.data.stopped });
}
