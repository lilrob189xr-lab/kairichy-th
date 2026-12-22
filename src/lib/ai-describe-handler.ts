// Request handling for POST /api/admin/describe, without Next, Supabase or the
// AI SDK so it can be tested. The model is only called for a verified admin.
import { buildPrompt, draftProblems, missingFields, parseDraftInput } from "./ai-description";

export interface Deps {
  isAdmin(token: string): Promise<boolean>;
  generate(system: string, prompt: string): Promise<string>;
}

type Result = { status: number; json: { draft: string } | { error: string } };
const fail = (status: number, error: string): Result => ({ status, json: { error } });

export async function handleDescribe(authorization: string | null, body: unknown, deps: Deps): Promise<Result> {
  const token = /^Bearer (\S+)$/.exec(authorization ?? "")?.[1];
  if (!token) return fail(401, "กรุณาเข้าสู่ระบบใหม่");
  if (!(await deps.isAdmin(token).catch(() => false))) return fail(403, "บัญชีนี้ไม่มีสิทธิ์ใช้งาน");

  const input = parseDraftInput(body);
  if (!input) return fail(400, "ข้อมูลสินค้าไม่ถูกต้องหรือยาวเกินไป");
  const missing = missingFields(input);
  if (missing.length) return fail(400, "กรอกเพิ่มก่อน: " + missing.join(", "));

  const { system, prompt } = buildPrompt(input);
  let draft: string;
  try {
    draft = (await deps.generate(system, prompt)).trim();
  } catch {
    return fail(502, "ระบบ AI ยังใช้งานไม่ได้ ลองใหม่อีกครั้ง");
  }
  const problems = draftProblems(draft, input);
  if (problems.length) return fail(422, `ร่างไม่ผ่านการตรวจ (${problems.join(", ")}) กดร่างใหม่อีกครั้ง`);
  return { status: 200, json: { draft } };
}
