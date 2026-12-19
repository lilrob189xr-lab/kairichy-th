// Proves a Command Center change leaves the website alone. Run from anywhere inside the repo.
//   node apps/command-center/scripts/verify-website-untouched.mjs [base-ref]   (default origin/main)
import { execFileSync } from "node:child_process";

const base = process.argv[2] ?? "origin/main";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const top = git("rev-parse", "--show-toplevel");
process.chdir(top);

// Files outside the module that this project is allowed to touch (owner-approved, Option A).
const ALLOWED_OUTSIDE = new Set(["tsconfig.json", ".github/workflows/command-center-ci.yml"]);
const changed = [...new Set([...git("diff", "--name-only", `${base}...HEAD`).split("\n"), ...git("diff", "--name-only", "HEAD").split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")])].filter(Boolean);
const outside = changed.filter((f) => !f.startsWith("apps/command-center/"));
const illegal = outside.filter((f) => !ALLOWED_OUTSIDE.has(f));
let fail = false;
if (illegal.length) { console.error("FAIL  files outside the module changed:\n  " + illegal.join("\n  ")); fail = true; }
else console.log(`PASS  only approved files changed outside apps/command-center (${outside.join(", ") || "none"})`);

if (outside.includes("tsconfig.json")) {
  const diff = git("diff", `${base}`, "--", "tsconfig.json").split("\n").filter((l) => /^[+-][^+-]/.test(l));
  const expected = ['-  "exclude": ["node_modules", "assets-original"]', '+  "exclude": ["node_modules", "assets-original", "apps"]'];
  if (JSON.stringify(diff) === JSON.stringify(expected)) console.log("PASS  tsconfig.json differs from base by exactly the approved `apps` exclude line");
  else { console.error("FAIL  tsconfig.json diff is not the approved single line:\n" + diff.join("\n")); fail = true; }
}
const deleted = git("diff", "--name-status", `${base}...HEAD`).split("\n").filter((l) => /^[DR]/.test(l));
if (deleted.length) { console.error("FAIL  deletions or renames:\n  " + deleted.join("\n  ")); fail = true; } else console.log("PASS  no deleted or renamed files");
let imports = "";
try { imports = git("grep", "-nE", "from ['\"](\\.\\./){3,}src/|from ['\"]@/lib/", "--", "apps/command-center/src"); } catch { /* no match */ }
if (imports) { console.error("FAIL  Command Center imports website code:\n" + imports); fail = true; } else console.log("PASS  Command Center imports nothing from the website");
process.exit(fail ? 1 : 0);
