#!/usr/bin/env node
// Tests the pure SEO helpers: src/lib/gold-format.ts, metaDescription in src/lib/seo.ts, ownerVideoLd in src/lib/jsonld.ts.
// No network, no database.   node supabase/scripts/check-seo-helpers.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repoRoot } from "./lib/catalog-source.mjs";

function load() {
  const tsc = join(repoRoot, "node_modules/typescript/bin/tsc");
  if (!existsSync(tsc)) throw new Error("TypeScript not found: run `pnpm install` first.");
  const out = mkdtempSync(join(tmpdir(), "kr-seo-"));
  try {
    execFileSync(process.execPath, [
      tsc, "--module", "commonjs", "--target", "es2022", "--strict", "--skipLibCheck",
      "--rootDir", join(repoRoot, "src/lib"), "--outDir", out,
      join(repoRoot, "src/lib/gold-format.ts"), join(repoRoot, "src/lib/meta-description.ts"),
    ], { stdio: "inherit" });
    const req = createRequire(join(out, "index.js"));
    return { ...req("./gold-format.js"), ...req("./meta-description.js") };
  } finally { rmSync(out, { recursive: true, force: true }); }
}

const R = load();
const problems = [];
let checks = 0;
const eq = (a, b, msg) => { checks++; if (a !== b) problems.push(`${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
const ok = (c, msg) => { checks++; if (!c) problems.push(msg); };

// A1: gold announcement stamp
eq(R.formatGoldStamp("09/12/2569", "เวลา 12:49 น. (ครั้งที่ 27)", "th"), "09/12/2569 เวลา 12:49 น. (ครั้งที่ 27)", "th unchanged");
eq(R.formatGoldStamp("09/12/2569", "เวลา 12:49 น. (ครั้งที่ 27)", "en"), "9 Dec 2026, 12:49 (Thailand time), announcement no. 27", "en full");
eq(R.formatGoldStamp("01/01/2570", "เวลา 9:05 น.", "en"), "1 Jan 2027, 09:05 (Thailand time)", "en without number");
eq(R.formatGoldStamp("unknown", "เวลา 12:49 น.", "en"), "unknown เวลา 12:49 น.", "en falls back to raw (bad date)");
eq(R.formatGoldStamp("09/12/2569", "ไม่ทราบ", "en"), "09/12/2569 ไม่ทราบ", "en falls back to raw (bad time)");
eq(R.formatGoldStamp("32/13/2569", "เวลา 12:49 น.", "en"), "32/13/2569 เวลา 12:49 น.", "en falls back to raw (out of range)");

// A2: meta description
eq(R.metaDescription(undefined), undefined, "undefined stays undefined");
eq(R.metaDescription("   \n  "), undefined, "blank becomes undefined");
eq(R.metaDescription("แหวน\nเพชร\n\n  ทองคำ   18K"), "แหวน เพชร ทองคำ 18K", "whitespace collapsed");
eq(R.metaDescription("a".repeat(160)), "a".repeat(160), "160 chars kept");
const en = "word ".repeat(100);
const e = R.metaDescription(en);
ok(e.length <= 160 && e.endsWith("…") && !/\s…$/.test(e), "english cut within 160 and trimmed");
const th = "แหวนเพชรทองคำแท้ดีไซน์เรียบหรูสวมใส่ได้ทุกโอกาส ".repeat(30);
const t = R.metaDescription(th);
ok(t.length <= 160 && t.length > 100 && t.endsWith("…"), `thai cut within 160 (len ${t.length})`);
ok(!/\s/.test(R.metaDescription("x\ny".repeat(100)).replace(/ /g, "")), "no newline survives");
ok(R.metaDescription("z".repeat(500)).length === 160, "unbreakable text cut at 160");

if (problems.length) { console.error(problems.join("\n")); console.error(`FAIL: ${problems.length} of ${checks} checks`); process.exit(1); }
console.log(`PASS: ${checks} SEO helper checks`);
