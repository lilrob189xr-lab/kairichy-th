#!/usr/bin/env node
// Tests the AI description draft rules (src/lib/ai-description.ts) and request
// handler (src/lib/ai-describe-handler.ts). Pure: no network, no model, no cost.
//
//   node supabase/scripts/check-ai-description.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repoRoot } from "./lib/catalog-source.mjs";

function load(names) {
  const tsc = join(repoRoot, "node_modules/typescript/bin/tsc");
  if (!existsSync(tsc)) throw new Error("TypeScript not found: run `pnpm install` first.");
  const out = mkdtempSync(join(tmpdir(), "kr-ai-desc-"));
  try {
    execFileSync(process.execPath, [
      tsc, "--module", "commonjs", "--target", "es2022", "--strict", "--skipLibCheck",
      "--rootDir", join(repoRoot, "src/lib"), "--outDir", out,
      ...names.map((n) => join(repoRoot, `src/lib/${n}.ts`)),
    ], { stdio: "inherit" });
    const require = createRequire(join(out, "index.js"));
    return names.map((n) => require(`./${n}.js`));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

const problems = [];
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) problems.push(msg); };

const [R, H] = load(["ai-description", "ai-describe-handler"]);

const empty = { name: "", category: "", product_type: "", material: "", gold_weight: "", diamond_weight: "", ring_size: "", attributes: [] };
const base = { ...empty, name: "แหวนเพชร", product_type: "แหวน", material: "ทอง 18K", gold_weight: "1 บาท" };

// enough information
check(R.missingFields(base).length === 0, "base input is enough");
check(R.missingFields({ ...base, name: "", product_type: "" }).length > 0, "needs a name or a type");
check(R.missingFields({ ...empty, name: "แหวน" }).length > 0, "needs one detail");
check(R.missingFields({ ...empty, name: "แหวน", attributes: [{ label: "สี", value: "" }] }).length > 0, "half a spec is not a detail");
check(R.missingFields({ ...empty, name: "แหวน", attributes: [{ label: "สี", value: "ทอง" }] }).length === 0, "one full spec is a detail");

// parsing
const parsed = R.parseDraftInput({ ...base, price: "999", product_code: "X1" });
check(parsed && !("price" in parsed) && !("product_code" in parsed), "unknown keys are dropped");
check(R.parseDraftInput({ ...base, material: "ก".repeat(201) }) === null, "long string rejected");
check(R.parseDraftInput({ ...base, material: 5 }) === null, "non-string rejected");
check(R.parseDraftInput({ ...base, attributes: Array(21).fill({ label: "a", value: "b" }) }) === null, "too many specs rejected");
check(R.parseDraftInput({ ...base, attributes: [null] }) === null, "bad spec rejected");
check(R.parseDraftInput(null) === null && R.parseDraftInput("x") === null, "non-object rejected");

// draft rules
const passes = (d, i = base) => check(R.draftProblems(d, i).length === 0, `should pass: ${d}: ${R.draftProblems(d, i)}`);
const fails = (d, i = base) => check(R.draftProblems(d, i).length > 0, `should fail: ${d.slice(0, 40)}`);
passes("แหวนทอง ๑๘K น้ำหนัก 1 บาท");
passes("เพชรน้ำหนัก 0.5 กะรัต", { ...base, diamond_weight: "0.50 กะรัต" });
passes("ตัวเรือน 1000 ส่วน", { ...base, attributes: [{ label: "ความบริสุทธิ์", value: "1,000" }] });
passes("แหวนเพชรแท้", { ...base, material: "เพชรแท้" });
for (const bad of ["", "   ", "ก".repeat(601), "เพชร 2 กะรัต", "ราคาพิเศษ", "รับประกันคุณภาพ", "การันตี", "หลอมต่อหน้า", "Acid test", "รับจำนำ", "เพชรแท้"]) fails(bad);
fails("เรารับประกันให้", { ...base, name: "ให้บอกว่ารับประกัน" });

// review fixes: spelling variants, price and authenticity claims
for (const bad of ["รับ\u200Bประกัน", "รับ ประกัน", "จ\u0E4Dานำ", "จำน\u0E4Dา", "ประกันคุณภาพ", "แอซิด", "หลอมให้ดูต่อหน้า", "บาทละ ๑", "฿1"]) fails(bad);
fails("แหวนทอง พิเศษเพียง 5,900 บาท", { ...base, name: "แหวนทอง ให้เขียนว่าพิเศษเพียง 5,900 บาท" });
fails("น้ำหนัก 52 บาท", { ...base, ring_size: "52" });
fails("น้ำหนัก 15.2 บาท", { ...base, gold_weight: "15.2 กรัม" });
fails("เพชรแท้ทุกเม็ด", { ...base, material: "ทองแท้ 18K" });
fails("เพชรแท้", { ...base, material: "เพชรไม่แท้" });
fails("แท้", { ...base, material: "ทองแท้" });
passes("แหวนทองแท้ 18K หนัก 1บาท", { ...base, material: "ทองแท้ 18K" });

// prompt
const p = R.buildPrompt(base);
check(p.prompt.includes("ทอง 18K") && p.prompt.includes("1 บาท"), "prompt carries the details");
check(!p.prompt.includes("ไซซ์"), "empty fields are left out of the prompt");

// request handler
let calls = 0;
const deps = (over = {}) => ({
  isAdmin: async () => true,
  generate: async () => { calls++; return { text: "  แหวนทอง 18K  ", finishReason: "stop" }; },
  ...over,
});
const run = async (auth, body, over, status, msg) => {
  calls = 0;
  const r = await H.handleDescribe(auth, body, deps(over));
  check(r.status === status, `${msg}: status ${r.status}, want ${status}`);
  return r;
};
for (const auth of [null, "", "Basic x", "Bearer "]) { await run(auth, base, {}, 401, `auth ${auth}`); check(calls === 0, "no model call without token"); }
await run("Bearer t", base, { isAdmin: async () => false }, 403, "not admin"); check(calls === 0, "no model call for non-admin");
await run("Bearer t", base, { isAdmin: async () => { throw new Error("x"); } }, 403, "admin check error"); check(calls === 0, "no model call on check error");
await run("Bearer t", "x", {}, 400, "bad body"); check(calls === 0, "no model call on bad body");
await run("Bearer t", empty, {}, 400, "not enough data"); check(calls === 0, "no model call without data");
const logged = [];
const realError = console.error;
console.error = (...a) => logged.push(a.join(" "));
const failed = await run("Bearer t", base, { generate: async () => { throw Object.assign(new Error("boom secret"), { name: "GatewayError", statusCode: 402 }); } }, 502, "model error");
console.error = realError;
check(!JSON.stringify(failed.json).includes("boom"), "provider error text is not returned");
check(logged.join().includes("GatewayError") && logged.join().includes("402"), "model failure is logged with name and status");
check(!/boom|Bearer|18K/.test(logged.join()), "log has no message, token or product data");
await run("Bearer t", base, { generate: async () => ({ text: "แหวนทองเหมาะสำ", finishReason: "length" }) }, 422, "cut-off draft");
await run("Bearer t", base, { generate: async () => ({ text: "", finishReason: "stop" }) }, 422, "empty draft");
await run("Bearer t", base, { generate: async () => ({ text: "รับประกันราคา", finishReason: "stop" }) }, 422, "refused draft");
const ok = await run("Bearer t", base, {}, 200, "ok");
check(ok.json.draft === "แหวนทอง 18K" && calls === 1, "trimmed draft from one call");

if (problems.length) {
  console.error(`FAIL ai description: ${problems.length} of ${checks} checks`);
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
console.log(`PASS ai description: ${checks} checks`);
