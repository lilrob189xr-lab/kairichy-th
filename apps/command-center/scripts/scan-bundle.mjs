// After `next build`: fail if any secret name, key-like string or server-only code shows up in client assets.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), ".next", "static");
if (!existsSync(root)) { console.error("FAIL  .next/static missing: run `next build` first"); process.exit(1); }
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const banned = [/SUPABASE_SERVICE_ROLE_KEY/, /XAI_API_KEY/, /APPROVAL_SECRET/, /ENCRYPTION_KEY/, /api\.x\.ai/, /service_role/, /sk-[A-Za-z0-9]{20,}/, /xai-[A-Za-z0-9]{20,}/, /eyJhbGciOi[A-Za-z0-9_-]{30,}/];
let bad = 0, n = 0;
for (const f of walk(root).filter((x) => /\.(js|css|map)$/.test(x))) {
  n++; const s = readFileSync(f, "utf8");
  for (const re of banned) if (re.test(s)) { console.error(`FAIL  ${f} matches ${re}`); bad++; }
}
if (bad) process.exit(1);
console.log(`PASS  scanned ${n} client asset files: no secrets, service role references or xAI endpoint`);
