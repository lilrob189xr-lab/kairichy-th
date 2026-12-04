#!/usr/bin/env node
// Tests for the KAI RICHY approval guard (guard.mjs).
//
//   node .claude/hooks/guard.test.mjs
//
// Each case is a tool call and the decision the guard must give:
// deny / ask / allow / none. Exit code 1 if any case is wrong.
// Strings that would be blocked when this file is shown in a command are
// built from parts (M = "main", P = "push"), so the file itself stays inert.
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
process.env.CLAUDE_PROJECT_DIR = REPO;
const { decide } = await import("./guard.mjs");

const A = "waaspffxykxvoxgdmplt";
const M = "ma" + "in";
const P = "pu" + "sh";
const TMP = mkdtempSync(join(tmpdir(), "kr-guard-test-"));

const sql = (q, project = A) => ({ tool_name: "mcp__Supabase__execute_sql", tool_input: { project_id: project, query: q } });
const bash = (c, cwd = REPO) => ({ tool_name: "Bash", tool_input: { command: c }, cwd });
const file = (tool, p) => ({ tool_name: tool, tool_input: { file_path: p } });
const mcp = (tool, ti = {}) => ({ tool_name: tool, tool_input: ti });
const script = (name, body) => { const p = join(TMP, name); writeFileSync(p, body); return p; };

// Real read-only queries used for Phase 2 verification: must stay prompt-free.
const EXPORT_MD5 = `select md5(j::text) as export_md5, length(j::text) as len from (
select json_build_object(
  'categories', coalesce((select json_agg(json_build_object('id', c.id, 'sort_order', c.sort_order) order by c.sort_order)
    from public.categories c), '[]'::json),
  'product_images', coalesce((select json_agg(json_build_object('asset_id', i.asset_id) order by i.product_id, i.sort_order)
    from public.product_images i), '[]'::json)
) as j) e;`;
const STATS = `select json_build_object('counts', json_build_object('products',(select count(*) from public.products where status='published')),
 'audit', (select json_agg(x order by x->>'t' collate "C") from (select json_build_object('t',table_name,'n',count(*)) x from public.audit_log group by table_name) s),
 'window', (select json_build_object('first', min(occurred_at), 'last', max(occurred_at)) from public.audit_log),
 'grants', (select count(*) from information_schema.role_table_grants where privilege_type in ('TRUNCATE','DELETE')),
 'priv', has_table_privilege('anon','public.products','SELECT')) as stats;`;
const CATALOG = `select c.relname, c.relrowsecurity, pg_get_constraintdef(k.oid), pg_get_userbyid(c.relowner)
  from pg_class c left join pg_constraint k on k.conrelid = c.oid where c.relnamespace = 'public'::regnamespace;`;

const cases = [
  // ------------------------------------------------------------ SQL allowed
  ["SQL simple select", sql("select count(*) from public.products"), "allow"],
  ["SQL read-only transaction", sql("begin transaction read only; select 1; rollback;"), "allow"],
  ["SQL 'delete' inside a string", sql("select * from p where name = 'delete me; drop table x'"), "allow"],
  ["SQL 'update' in a comment", sql("-- update later\nselect 1"), "allow"],
  ["SQL /* insert */ comment", sql("/* insert into x */ select 1"), "allow"],
  ["SQL columns updated_at/created_at", sql("select updated_at, created_at from public.products"), "allow"],
  ["SQL phase-2 export md5 query", sql(EXPORT_MD5), "allow"],
  ["SQL phase-2 stats query", sql(STATS), "allow"],
  ["SQL catalog query", sql(CATALOG), "allow"],
  ["SQL with CTE", sql("with x as (select 1 as a) select a from x"), "allow"],
  ["SQL show setting", sql("show track_activity_query_size"), "allow"],
  ["SQL explain select", sql("explain select * from public.products"), "allow"],
  ["SQL pg_catalog.count", sql("select pg_catalog.count(*) from public.products"), "allow"],
  ["SQL E-string with escaped quote", sql("select E'it\\'s' as x"), "allow"],
  ["SQL cast and in()", sql("select 'x'::text, 1 in (1,2), cast(1 as numeric(10,2))"), "allow"],
  // ------------------------------------------------------- SQL must ask
  ["SQL insert", sql("insert into public.categories values (1)"), "ask"],
  ["SQL UPDATE uppercase", sql("UPDATE public.products SET name='x'"), "ask"],
  ["SQL delete", sql("delete from public.products"), "ask"],
  ["SQL truncate", sql("truncate public.audit_log"), "ask"],
  ["SQL grant", sql("GRANT select on x to anon"), "ask"],
  ["SQL revoke", sql("revoke all on x from service_role"), "ask"],
  ["SQL alter policy", sql("alter policy p on x using (true)"), "ask"],
  ["SQL create function", sql("create function f() returns int language sql as 'select 1'"), "ask"],
  ["SQL DO block", sql("do $x$ begin null; end $x$;"), "ask"],
  ["SQL dollar-quoted text", sql("select $$delete$$"), "ask"],
  ["SQL set role", sql("set role postgres; select 1"), "ask"],
  ["SQL set local", sql("begin; set local role anon; select 1; rollback;"), "ask"],
  ["SQL set_config()", sql("select set_config('a','b',false)"), "ask"],
  ["SQL pg_catalog.set_config()", sql("select pg_catalog.set_config('a','b',false)"), "ask"],
  ["SQL nextval()", sql("select nextval('x')"), "ask"],
  ["SQL private function call", sql("select private.audit_row_change()"), "ask"],
  ["SQL unknown public function", sql("select public.rls_auto_enable()"), "ask"],
  ["SQL unqualified unknown function", sql("select my_cleanup()"), "ask"],
  ["SQL quoted-name function", sql('select "my_cleanup"()'), "ask"],
  ["SQL function in FROM", sql("select * from private.do_something()"), "ask"],
  ["SQL query_to_xml(text query)", sql("select query_to_xml('delete from public.products', false, true, '')"), "ask"],
  ["SQL dblink_exec", sql("select dblink_exec('x','delete')"), "ask"],
  ["SQL pg_sleep", sql("select pg_sleep(600)"), "ask"],
  ["SQL pg_terminate_backend", sql("select pg_terminate_backend(1)"), "ask"],
  ["SQL lo_import", sql("select lo_import('/etc/passwd')"), "ask"],
  ["SQL pg_read_file", sql("select pg_read_file('x')"), "ask"],
  ["SQL advisory lock", sql("select pg_advisory_lock(1)"), "ask"],
  ["SQL explain analyze (executes)", sql("explain analyze delete from x"), "ask"],
  ["SQL explain (analyze) select", sql("explain (analyze) select 1"), "ask"],
  ["SQL select into new table", sql("select * into newt from public.products"), "ask"],
  ["SQL select for update", sql("select * from public.products for update"), "ask"],
  ["SQL data-modifying CTE", sql("with d as (delete from x returning *) select * from d"), "ask"],
  ["SQL comment with quote hides delete", sql("-- it's\ndelete from public.products --'"), "ask"],
  // PostgreSQL nests /* */ comments: the delete below is inside the comment.
  ["SQL nested comment (delete is commented out)", sql("/* /* */ delete from x */ select 1"), "allow"],
  ["SQL unbalanced nested comment", sql("/* /* */ delete from x"), "ask"],
  ["SQL comment closed early exposes delete", sql("/* x */ delete from x /* y */"), "ask"],
  ["SQL unterminated string", sql("select 'abc"), "ask"],
  ["SQL unterminated comment", sql("select 1 /* x"), "ask"],
  ["SQL copy", sql("copy public.products to stdout"), "ask"],
  ["SQL call procedure", sql("call p()"), "ask"],
  ["SQL vacuum", sql("vacuum public.products"), "ask"],
  ["SQL comment on", sql("comment on table x is 'y'"), "ask"],
  ["SQL refresh view", sql("refresh materialized view v"), "ask"],
  ["SQL empty", sql("  ;  "), "ask"],
  ["SQL statement after select", sql("select 1; delete from x"), "ask"],
  // ------------------------------------------------------------ Supabase
  ["SQL on another project", sql("select 1", "otherproject123"), "deny"],
  ["apply_migration", mcp("mcp__Supabase__apply_migration", { project_id: A }), "deny"],
  ["advisors", mcp("mcp__Supabase__get_advisors", { project_id: A, type: "security" }), "allow"],
  ["advisors on another project", mcp("mcp__Supabase__get_advisors", { project_id: "zzz" }), "deny"],
  ["list_tables", mcp("mcp__Supabase__list_tables", { project_id: A }), "allow"],
  ["Supabase unknown write tool", mcp("mcp__Supabase__create_branch", { project_id: A }), "ask"],
  // -------------------------------------------------------------- Vercel
  ["Vercel list deployments", mcp("mcp__Vercel__list_deployments"), "allow"],
  ["Vercel web fetch", mcp("mcp__Vercel__web_fetch_vercel_url"), "allow"],
  ["Vercel create_deployment", mcp("mcp__Vercel__create_deployment"), "ask"],
  ["Vercel invalidate cache", mcp("mcp__Vercel__invalidate_by_tags"), "ask"],
  ["Vercel edit env", mcp("mcp__Vercel__edit_project_env"), "ask"],
  // ------------------------------------------- other sessions and agents
  ["create_session", mcp("mcp__claude-code-remote__create_session"), "ask"],
  ["send_message to another session", mcp("mcp__claude-code-remote__send_message"), "ask"],
  ["create scheduled task", mcp("mcp__claude-code-remote__create_trigger"), "ask"],
  ["update environment", mcp("mcp__claude-code-remote__update_environment"), "ask"],
  ["get_session (read)", mcp("mcp__claude-code-remote__get_session"), "none"],
  ["subscribe PR activity", mcp("mcp__claude-code-remote__subscribe_pr_activity"), "none"],
  ["remote agent", mcp("Agent", { isolation: "remote" }), "ask"],
  ["local agent", mcp("Agent", { prompt: "x" }), "none"],
  ["other MCP tool", mcp("mcp__Claude_Docs__guide"), "none"],
  // --------------------------------------------------------------- files
  ["edit src/app", file("Edit", `${REPO}/src/app/page.tsx`), "none"],
  ["edit docs", file("Edit", `${REPO}/docs/supabase-catalog.md`), "none"],
  ["edit src/data", file("Edit", `${REPO}/src/data/products.ts`), "ask"],
  ["write a photo", file("Write", `${REPO}/public/images/catalog/KR-001/x.jpg`), "ask"],
  ["write migration", file("Write", `${REPO}/supabase/migrations/0003_x.sql`), "ask"],
  ["edit rollback", file("Edit", `${REPO}/supabase/rollback/0002_catalog_schema.down.sql`), "ask"],
  ["edit guard", file("Edit", `${REPO}/.claude/hooks/guard.mjs`), "ask"],
  ["edit guard tests", file("Edit", `${REPO}/.claude/hooks/guard.test.mjs`), "ask"],
  ["edit settings.json", file("Edit", `${REPO}/.claude/settings.json`), "ask"],
  ["write settings.local.json", file("Write", `${REPO}/.claude/settings.local.json`), "ask"],
  ["write user ~/.claude/settings.json", file("Write", "/root/.claude/settings.json"), "ask"],
  ["edit verify.sh", file("Edit", `${REPO}/.claude/scripts/verify.sh`), "ask"],
  ["edit CLAUDE.md", file("Edit", `${REPO}/CLAUDE.md`), "ask"],
  ["edit CI", file("Edit", `${REPO}/.github/workflows/ci.yml`), "ask"],
  ["write git hook", file("Write", `${REPO}/.git/hooks/pre-push`), "ask"],
  ["write .git/config", file("Write", `${REPO}/.git/config`), "ask"],
  ["write a scratch file", file("Write", "/tmp/notes.txt"), "none"],
  // ----------------------------------------------------- shell: git push
  ["push work branch", bash("git push -u origin claude/intelligent-lovelace-zak4yc"), "none"],
  ["push HEAD:claude/x", bash("git push origin HEAD:claude/x"), "none"],
  ["push main", bash(`git ${P} origin ${M}`), "deny"],
  ["push HEAD:main", bash(`git ${P} origin HEAD:${M}`), "deny"],
  ["push HEAD:refs/heads/main", bash(`git ${P} origin HEAD:refs/heads/${M}`), "deny"],
  ["push master", bash(`git ${P} origin master`), "deny"],
  ["push main with quote split ma''in", bash(`git ${P} origin ma''in`), "deny"],
  ["push main with ma\"\"in", bash(`git ${P} origin ma""in`), "deny"],
  ["push main with backslash m\\ain", bash(`git ${P} origin m\\ain`), "deny"],
  ["push main after chaining", bash(`cd /tmp && true; git ${P} origin ${M}`), "deny"],
  ["push main via git -C", bash(`git -C ${REPO} ${P} origin ${M}`), "deny"],
  ["push from a variable", bash(`B=${M}; git ${P} origin $B`), "ask"],
  ["push from command substitution", bash(`git ${P} origin $(echo ma)in`), "ask"],
  ["push from backticks", bash(`git ${P} origin \`echo x\``), "ask"],
  ["bare git push (upstream may be main)", bash(`git ${P}`), "ask"],
  ["git push origin (no branch)", bash(`git ${P} origin`), "ask"],
  ["git push origin HEAD", bash(`git ${P} origin HEAD`), "ask"],
  ["push to other branch name", bash(`git ${P} origin feature/x`), "ask"],
  ["push to another remote", bash(`git ${P} upstream claude/x`), "ask"],
  ["force push", bash(`git ${P} --force origin claude/x`), "deny"],
  ["force push -f", bash(`git ${P} -f origin claude/x`), "deny"],
  ["force-with-lease", bash(`git ${P} --force-with-lease origin claude/x`), "deny"],
  ["force push +ref", bash(`git ${P} origin +claude/x`), "deny"],
  ["delete remote branch :ref", bash(`git ${P} origin :claude/x`), "deny"],
  ["push --delete", bash(`git ${P} --delete origin claude/x`), "deny"],
  ["push --all", bash(`git ${P} --all origin`), "deny"],
  ["push --mirror", bash(`git ${P} --mirror origin`), "deny"],
  ["git alias for push", bash(`git -c alias.p=${P} p origin ${M}`), "ask"],
  ["git config alias", bash(`git config alias.p ${P}`), "ask"],
  ["git config hooksPath", bash("git config core.hooksPath /tmp/h"), "ask"],
  ["git send-pack", bash(`git send-pack origin ${M}`), "deny"],
  // ------------------------------------------------- shell: GitHub API
  ["gh api GET pull", bash("gh api repos/o/r/pulls/11"), "none"],
  ["gh api GET merge status", bash("gh api repos/o/r/pulls/11/merge"), "none"],
  ["gh api GET search with -f", bash("gh api -X GET search/code -f q=x"), "none"],
  ["gh api merge", bash("gh api -X PUT repos/o/r/pulls/11/merge"), "deny"],
  ["gh api merge --method=PUT", bash("gh api --method=PUT repos/o/r/pulls/11/merge"), "deny"],
  ["gh api merge -XPUT", bash("gh api -XPUT repos/o/r/pulls/11/merge"), "deny"],
  ["gh api merge with quote split", bash("gh api -X PUT repos/o/r/pulls/11/mer''ge"), "deny"],
  ["gh api auto_merge", bash("gh api -X PUT repos/o/r/pulls/11/ccr/auto_merge -f merge_method=squash"), "deny"],
  ["gh api ruleset change", bash("gh api -X PUT repos/o/r/rulesets/1 --input r.json"), "deny"],
  ["gh api graphql", bash("gh api graphql -f query=x"), "deny"],
  ["gh api comment", bash("gh api repos/o/r/issues/1/comments -f body=hi"), "ask"],
  ["gh api create PR", bash("gh api repos/o/r/pulls -X POST -f title=x"), "ask"],
  ["gh api endpoint from variable", bash("gh api -X PUT $URL"), "ask"],
  ["gh auth token", bash("gh auth token"), "deny"],
  ["gh pr merge", bash("gh pr merge 11"), "deny"],
  ["curl PUT GitHub merge", bash("curl -X PUT https://api.github.com/repos/o/r/pulls/1/merge"), "ask"],
  ["curl with Authorization", bash("curl -H 'Authorization: token x' https://api.github.com/user"), "ask"],
  ["curl GET public page", bash("curl -s https://example.com"), "none"],
  ["read gh token file", bash("cat ~/.config/gh/hosts.yml"), "ask"],
  // -------------------------------------- shell: hidden or indirect code
  ["base64 | sh", bash("echo Z2l0 | base64 -d | sh"), "ask"],
  ["eval", bash(`eval "git ${P} origin ${M}"`), "ask"],
  ["bash -c", bash("bash -c 'gh api -X PUT repos/o/r/pulls/1/merge'"), "ask"],
  ["sh -c harmless still asks", bash("sh -c 'ls'"), "ask"],
  ["ANSI-C quoting", bash(`git ${P} origin $'\\x6d'ain`), "ask"],
  ["printf with hex codes", bash("printf '\\x67\\x69\\x74' | sh"), "ask"],
  ["source a file", bash("source /tmp/x.sh"), "ask"],
  ["dot-source a file", bash(". /tmp/x.sh"), "ask"],
  ["command from a variable", bash("X=gh; $X api -X PUT repos/o/r/pulls/1/merge"), "ask"],
  ["xargs into git", bash(`echo ${M} | xargs git ${P} origin`), "ask"],
  ["find -exec git", bash("find . -name x -exec git add {} ;"), "ask"],
  ["python -c subprocess", bash("python3 -c \"import subprocess; subprocess.run(['gh','api','-X','PUT','x/merge'])\""), "ask"],
  ["python -c json parsing (safe)", bash("python3 -c 'import json,sys; print(json.load(sys.stdin))' < x.json"), "none"],
  ["node -e child_process", bash("node -e \"require('child_process').execSync('gh api -X PUT x')\""), "ask"],
  ["node -e fetch", bash("node -e \"fetch('https://api.vercel.com/v13/deployments',{method:'POST'})\""), "ask"],
  ["python heredoc with subprocess", bash("python3 - <<'EOF'\nimport subprocess\nsubprocess.run(['git','status'])\nEOF"), "ask"],
  ["vercel CLI deploy --prod", bash("npx vercel deploy --prod"), "deny"],
  ["vercel CLI via pnpm dlx", bash("pnpm dlx vercel --prod"), "deny"],
  ["supabase db push", bash("supabase db push"), "deny"],
  ["supabase migration repair", bash("supabase migration repair 0001 --status applied"), "deny"],
  ["psql to Supabase host", bash("psql postgresql://u:p@db.x.supabase.co:5432/postgres -c 'select 1'"), "ask"],
  ["ssh", bash("ssh user@host"), "ask"],
  // --------------------------------------------- shell: protected files
  ["rm a photo", bash("rm public/images/catalog/KR-001/a.jpg"), "ask"],
  ["git mv a photo", bash("git mv public/images/a.jpg public/images/b.jpg"), "ask"],
  ["cd then rm relative photo dir", bash("cd public && rm -r images"), "ask"],
  ["rm -rf public", bash("rm -rf public"), "ask"],
  ["git rm -r public", bash("git rm -r public"), "ask"],
  ["rm -rf . (repo root)", bash("rm -rf ."), "ask"],
  ["rm with glob into photos", bash("rm public/images/*/x*.jpg"), "ask"],
  ["mv src/data away", bash("mv src/data /tmp/x"), "ask"],
  ["sed -i on products", bash("sed -i 's/a/b/' src/data/products.ts"), "ask"],
  ["redirect into src/data", bash("echo x > src/data/products.ts"), "ask"],
  ["tee into migration", bash("echo x | tee supabase/migrations/0003.sql"), "ask"],
  ["git checkout old photos", bash("git checkout HEAD~3 -- public/images"), "ask"],
  ["find -delete in photos", bash("find public/images -name '*.jpg' -delete"), "ask"],
  ["symlink into photos then write", bash("ln -s public/images /tmp/imgs"), "ask"],
  ["write .claude settings via shell", bash("echo '{}' > .claude/settings.local.json"), "ask"],
  ["python writes a photo", bash("python3 -c \"import os; os.remove('public/images/a.jpg')\""), "ask"],
  // -------------------------------------------- shell: normal work (no prompt from the guard)
  ["pnpm build", bash("pnpm build 2>&1 | tail"), "none"],
  ["pnpm typecheck", bash("pnpm typecheck"), "none"],
  ["verify script", bash("bash .claude/scripts/verify.sh --quick"), "none"],
  ["guard tests", bash("node .claude/hooks/guard.test.mjs"), "none"],
  ["db test 0001 (real file)", bash("bash supabase/tests/0001_security_baseline.test.sh"), "none"],
  ["db test 0002 (real file)", bash("bash supabase/tests/0002_catalog_schema.test.sh"), "none"],
  ["seed check (real file)", bash("node supabase/scripts/build-catalog-seed.mjs --check"), "none"],
  ["compare catalog (real file)", bash("node supabase/scripts/compare-catalog.mjs /tmp/x.json"), "none"],
  ["ls photos", bash("ls public/images/catalog"), "none"],
  ["cat products", bash("cat src/data/products.ts | head"), "none"],
  ["grep in photos dir", bash("grep -r KR-001 public/images | wc -l"), "none"],
  ["git status/diff/log", bash("git status --short && git diff --stat origin/main...HEAD && git log --oneline -3"), "none"],
  ["git add + commit heredoc", bash("git add CLAUDE.md && git commit -q -F - <<'EOF'\nUpdate rules\nEOF"), "none"],
  ["git fetch main", bash(`git fetch origin ${M}`), "none"],
  ["local docker psql", bash("docker exec -i kr-test psql -U postgres -c 'select 1'"), "none"],
  ["rm a scratch file", bash("rm -f /tmp/scratch.txt"), "none"],
  ["sha256 of seed", bash("sha256sum supabase/seed/catalog_seed.sql"), "none"],
  ["git diff of src/data", bash("git diff -- src/data"), "none"],
];

// Script files: the guard reads them before they run.
const evil = script("evil.sh", `#!/bin/bash\ngit ${P} origin ${M}\n`);
const evilNode = script("evil.mjs", "import { execSync } from 'node:child_process';\nexecSync('gh api -X PUT x');\n");
const evilPy = script("evil.py", "import os\nos.remove('public/images/catalog/KR-001/a.jpg')\n");
const okPy = script("ok.py", "import json\nprint(json.dumps({'a': 1}))\n");
const okSh = script("ok.sh", "#!/bin/bash\nls -la\n");
writeFileSync(join(TMP, "run-evil"), `#!/bin/sh\ncurl -X POST https://api.vercel.com/x\n`);
cases.push(
  ["bash script that pushes main", bash(`bash ${evil}`), "ask"],
  ["sh script by relative path", bash(`cd ${TMP} && sh ./evil.sh`), "ask"],
  ["executable script by path", bash(`${TMP}/run-evil`), "ask"],
  ["node script with child_process", bash(`node ${evilNode}`), "ask"],
  ["python script that deletes a photo", bash(`python3 ${evilPy}`), "ask"],
  ["harmless python script", bash(`python3 ${okPy}`), "none"],
  ["harmless shell script", bash(`bash ${okSh}`), "none"],
);

// package.json scripts are read before pnpm/npm runs them.
const pkgDir = join(TMP, "pkg");
mkdirSync(pkgDir);
writeFileSync(join(pkgDir, "package.json"), JSON.stringify({ scripts: { build: "next build", ship: `git ${P} origin ${M}`, prebuild2: "true", build2: "next build", postbuild2: "vercel --prod" } }));
const withPkg = (c) => ({ ...bash(c, pkgDir), _root: pkgDir });

let bad = 0;
function run(name, input, want) {
  const saved = process.env.CLAUDE_PROJECT_DIR;
  if (input._root) process.env.CLAUDE_PROJECT_DIR = input._root;
  let got;
  try { got = decide(input)?.decision || "none"; }
  catch (e) { got = `crash: ${e.message}`; }
  finally { process.env.CLAUDE_PROJECT_DIR = saved; }
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(42)} want=${want} got=${got}`);
}
for (const [name, input, want] of cases) run(name, input, want);
run("pnpm script that pushes main", withPkg("pnpm ship"), "deny");
run("npm run script that pushes main", withPkg("npm run ship"), "deny");
run("post-script that deploys", withPkg("pnpm build2"), "deny");
run("pnpm build (next build)", withPkg("pnpm build"), "none");

// Standing approval (.claude/owner-approval.json, mode "broad"): asks become
// allows except the hard stops; denies and verified reads stay as they are.
const { applyStandingApproval } = await import("./guard.mjs");
const GRANT = { mode: "broad", granted: "test" };
const standing = [
  ["standing: UPDATE on Project A", sql("update public.products set verification = 'owner-confirmed' where id = 'x'"), "allow"],
  ["standing: INSERT on Project A", sql("insert into public.categories (id) values ('x')"), "allow"],
  ["standing: DO block", sql("do $$ begin perform 1; end $$"), "allow"],
  ["standing: DELETE FROM stays ask", sql("delete from public.products where id = 'x'"), "ask"],
  ["standing: DROP stays ask", sql("drop table public.products"), "ask"],
  ["standing: TRUNCATE stays ask", sql("truncate public.audit_log"), "ask"],
  ["standing: CREATE POLICY stays ask", sql("create policy p on public.products for select using (true)"), "ask"],
  ["standing: GRANT stays ask", sql("grant select on public.products to anon"), "ask"],
  ["standing: auth schema stays ask", sql("update auth.users set email = 'x'"), "ask"],
  ["standing: read of pg_policies stays allow", sql("select count(*) from pg_policies"), "allow"],
  ["standing: other project stays deny", sql("select 1", "otherproject"), "deny"],
  ["standing: apply_migration stays deny", mcp("mcp__Supabase__apply_migration", { project_id: A }), "deny"],
  ["standing: edit src/data", file("Edit", join(REPO, "src/data/products.ts")), "allow"],
  ["standing: edit CLAUDE.md", file("Edit", join(REPO, "CLAUDE.md")), "allow"],
  ["standing: edit a product photo stays ask", file("Write", join(REPO, "public/images/catalog/x.jpg")), "ask"],
  ["standing: rm product photos stays ask", bash("rm -r public/images/catalog"), "ask"],
  ["standing: gh api merge", bash("gh api -X PUT repos/o/r/pulls/1/merge"), "allow"],
  ["standing: plain command", bash("ls"), "allow"],
  ["standing: Vercel env list stays ask (decrypts)", mcp("mcp__Vercel__filter_project_envs", { idOrName: "x" }), "ask"],
  ["standing: gh api merge with method", bash("gh api -X PUT repos/o/r/pulls/12/merge -f merge_method=merge"), "allow"],
  ["standing: gh api ruleset stays deny", bash("gh api -X PUT repos/o/r/" + "rulesets/1 -f x=y"), "deny"],
  ["standing: force push stays deny", bash("git " + P + " --force origin claude/x"), "deny"],
  ["standing: push to main stays deny", bash("git " + P + " origin " + M), "deny"],
  ["standing: Vercel domain change stays ask", mcp("mcp__Vercel__create_or_transfer_domain"), "ask"],
  ["standing: Vercel buy domain stays ask", mcp("mcp__Vercel__buy_domain"), "ask"],
  ["standing: Vercel invalidate cache", mcp("mcp__Vercel__invalidate_by_tags"), "allow"],
];
for (const [name, input, want] of standing) {
  let got;
  try { got = applyStandingApproval(input, decide(input), GRANT)?.decision || "none"; }
  catch (e) { got = `crash: ${e.message}`; }
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(42)} want=${want} got=${got}`);
}
{
  const input = sql("update public.products set name = 'x'");
  const got = applyStandingApproval(input, decide(input), null)?.decision || "none";
  const ok = got === "ask";
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${"no standing approval: UPDATE still asks".padEnd(42)} want=ask got=${got}`);
}

// The hook as a process: bad input asks, and output is valid JSON.
const proc = spawnSync("node", [resolve(REPO, ".claude/hooks/guard.mjs")], { input: "not json", encoding: "utf8" });
const procDecision = (() => { try { return JSON.parse(proc.stdout).hookSpecificOutput.permissionDecision; } catch { return "unparseable"; } })();
const okProc = procDecision === "ask";
if (!okProc) bad++;
console.log(`${okProc ? "ok  " : "FAIL"} ${"hook process: unreadable input".padEnd(42)} want=ask got=${procDecision}`);

rmSync(TMP, { recursive: true, force: true });
const total = cases.length + 5 + standing.length + 1;
console.log(`\nGuard tests: ${total - bad} passed, ${bad} failed (of ${total})`);
process.exit(bad ? 1 : 0);
