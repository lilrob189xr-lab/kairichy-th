#!/usr/bin/env node
// KAI RICHY approval guard: a Claude Code PreToolUse hook.
//
// Lets Claude work on its own for low-risk steps and stops it at the steps the
// owner must approve. For each tool call it answers one of:
//   deny  - never allowed from a session (the call is blocked, no prompt)
//   ask   - the owner must approve this exact call (a prompt, even in Auto mode)
//   allow - verified read-only call, runs without a prompt
//   none  - normal permission rules apply
//
// Fail-safe by design:
//   - SQL is allowed without a prompt only when every statement and every
//     function call is on a verified read-only allowlist; anything else asks.
//   - Shell text is normalised (quotes, escapes) before it is checked, and any
//     construct that hides what will run (eval, base64, sh -c, variables in a
//     sensitive command, scripts and inline code that spawn processes or use
//     the network) asks the owner.
//   - If this hook crashes or cannot read its input, the call asks (in code)
//     or is blocked (settings.json runs it with `|| exit 2`).
// It is a guard rail against mistakes, not a sandbox: see docs in CLAUDE.md.
// Remove this file and its entry in .claude/settings.json to undo it.
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, basename, resolve, isAbsolute, extname } from "node:path";
import { pathToFileURL } from "node:url";

export const PROJECT_A = "waaspffxykxvoxgdmplt";

const r = (decision, reason) => ({ decision, reason });
const ASK = (why) => r("ask", why);
const DENY = (why) => r("deny", why);
const ALLOW = (why) => r("allow", why);
// Strongest decision wins: deny > ask > allow > none.
const RANK = { deny: 3, ask: 2, allow: 1 };
function strongest(...ds) {
  let best = null;
  for (const d of ds) if (d && (!best || RANK[d.decision] > RANK[best.decision])) best = d;
  return best;
}

// =============================================================== protected files
// Paths whose change needs the owner's approval. Each pattern also matches the
// directory itself, so `rm -r public/images` is caught as well as its files.
const PROTECTED = [
  [/(^|\/)public\/images(\/|$)/, "product photos (never delete, rename or remap without approval)"],
  [/(^|\/)src\/data(\/|$)/, "product and category data (owner-confirmed information)"],
  [/(^|\/)supabase\/migrations(\/|$)/, "database migrations"],
  [/(^|\/)supabase\/rollback(\/|$)/, "database rollback scripts"],
  [/(^|\/)\.claude(\/|$)/, "Claude settings, hooks and the approval guard"],
  [/(^|\/)CLAUDE\.md$/, "the project rules (CLAUDE.md)"],
  [/(^|\/)\.github(\/|$)/, "CI workflows and branch checks"],
  [/(^|\/)\.git\/(hooks|config|info)(\/|$)/, "git hooks and git configuration"],
];
export function protectedReason(p) {
  for (const [re, why] of PROTECTED) if (re.test(p)) return why;
  return null;
}
// Directories that contain protected paths: deleting or moving one of them
// (or the repository root) would also change protected files.
const PROTECTED_ROOTS = ["public", "public/images", "src", "src/data", "supabase",
  "supabase/migrations", "supabase/rollback", ".claude", ".github", ".git"];

function realish(p) {
  try { return realpathSync(p); } catch { /* not there yet */ }
  try { return resolve(realpathSync(dirname(p)), basename(p)); } catch { return p; }
}
function fileReason(p) {
  return protectedReason(p) || protectedReason(realish(p));
}

// ===================================================================== SQL
// One pass over the text: comments, strings and quoted identifiers become
// placeholders, so a keyword inside data or a comment is never counted, and a
// quote inside a comment can never hide code. Nested /* */ comments follow
// PostgreSQL. Dollar-quoted bodies (functions, DO blocks) are not read-only.
export function sqlCode(q) {
  let out = "";
  let i = 0;
  const n = q.length;
  while (i < n) {
    const c = q[i], d = q[i + 1];
    if (c === "-" && d === "-") {
      const j = q.indexOf("\n", i);
      i = j < 0 ? n : j;
      out += " ";
      continue;
    }
    if (c === "/" && d === "*") {
      let depth = 1;
      i += 2;
      while (i < n && depth > 0) {
        if (q[i] === "/" && q[i + 1] === "*") { depth++; i += 2; }
        else if (q[i] === "*" && q[i + 1] === "/") { depth--; i += 2; }
        else i++;
      }
      if (depth > 0) return { error: "an unterminated /* comment" };
      out += " ";
      continue;
    }
    if (c === "'") {
      // E'...' strings allow backslash escapes.
      const esc = /[eE]$/.test(out) && !/[A-Za-z0-9_]/.test(out[out.length - 2] || "");
      i++;
      let closed = false;
      while (i < n) {
        if (esc && q[i] === "\\") { i += 2; continue; }
        if (q[i] === "'") {
          if (q[i + 1] === "'") { i += 2; continue; }
          closed = true; i++; break;
        }
        i++;
      }
      if (!closed) return { error: "an unterminated string" };
      out += " '' ";
      continue;
    }
    if (c === '"') {
      i++;
      let closed = false;
      while (i < n) {
        if (q[i] === '"') {
          if (q[i + 1] === '"') { i += 2; continue; }
          closed = true; i++; break;
        }
        i++;
      }
      if (!closed) return { error: "an unterminated quoted name" };
      out += " qident ";
      continue;
    }
    if (c === "$" && !/[A-Za-z0-9_]/.test(q[i - 1] || "") && /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.test(q.slice(i))) {
      return { error: "a dollar-quoted body (function or DO block code)" };
    }
    out += c;
    i++;
  }
  return { code: out };
}

// Statements that may start a read-only request.
const SQL_START = /^(select|with|values|table|show|explain|begin|start\s+transaction|commit|end|rollback|abort)\b/;
// Words that make a statement change something (or run code) wherever they
// appear outside strings and comments.
const SQL_WRITE = /\b(insert|update|delete|merge|upsert|truncate|alter|create|drop|grant|revoke|comment|copy|call|do|vacuum|analyze|analyse|reindex|cluster|refresh|lock|security|reassign|import|listen|unlisten|notify|prepare|execute|deallocate|set|reset|discard|checkpoint|load|into|savepoint|release|declare|fetch|move|close|owner|replace)\b/;
// SQL keywords and type names that may be followed by "(" without being a
// function call.
const SQL_PAREN_WORDS = new Set(("in exists values as over filter using on and or not any some all array row cast " +
  "extract position substring trim overlay case when then else select from where join lateral with by partition " +
  "within group having union except intersect is between like ilike similar distinct interval numeric decimal " +
  "varchar char character bit varbit timestamp timestamptz time timetz float double precision explain recursive " +
  "materialized grouping rollup cube sets ordinality only collate at zone escape limit offset order nulls " +
  "table returns of qident_never").split(" "));
// Verified read-only functions (pg_catalog, immutable or stable, no side
// effects, cannot run a query given as text).
const SQL_READ_FUNCS = new Set((
  "count sum min max avg bool_and bool_or every stddev variance array_agg string_agg json_agg jsonb_agg " +
  "json_object_agg jsonb_object_agg json_build_object jsonb_build_object json_build_array jsonb_build_array " +
  "to_json to_jsonb row_to_json array_to_json jsonb_pretty json_each jsonb_each json_each_text jsonb_each_text " +
  "json_array_elements jsonb_array_elements json_array_elements_text jsonb_array_elements_text json_array_length " +
  "jsonb_array_length json_typeof jsonb_typeof json_object_keys jsonb_object_keys jsonb_strip_nulls jsonb_set " +
  "jsonb_path_query jsonb_path_exists json_extract_path jsonb_extract_path json_extract_path_text " +
  "jsonb_extract_path_text coalesce nullif greatest least md5 sha224 sha256 sha384 sha512 encode " +
  "length char_length character_length octet_length bit_length lower upper initcap btrim ltrim rtrim substr " +
  "replace regexp_replace regexp_match regexp_matches regexp_split_to_array regexp_split_to_table regexp_like " +
  "regexp_count split_part concat concat_ws format left right lpad rpad strpos starts_with reverse repeat " +
  "translate ascii chr normalize is_normalized quote_ident quote_literal quote_nullable to_char to_number " +
  "to_date to_timestamp date_trunc date_part date_bin age now clock_timestamp statement_timestamp " +
  "transaction_timestamp make_date make_time make_timestamp make_interval justify_interval abs round trunc " +
  "floor ceil ceiling mod power sqrt cbrt exp ln log sign div width_bucket generate_series generate_subscripts " +
  "unnest array_length array_lower array_upper array_ndims array_dims array_to_string string_to_array " +
  "array_position array_positions array_remove array_replace array_append array_prepend array_cat cardinality " +
  "row_number rank dense_rank percent_rank cume_dist ntile lag lead first_value last_value nth_value " +
  "percentile_cont percentile_disc mode xpath xpath_exists " +
  "has_table_privilege has_column_privilege has_any_column_privilege has_function_privilege " +
  "has_schema_privilege has_database_privilege has_sequence_privilege has_type_privilege pg_has_role " +
  "row_security_active pg_get_constraintdef pg_get_indexdef pg_get_triggerdef pg_get_functiondef " +
  "pg_get_function_identity_arguments pg_get_function_arguments pg_get_function_result pg_get_viewdef " +
  "pg_get_expr pg_get_userbyid pg_get_serial_sequence pg_get_ruledef pg_get_statisticsobjdef " +
  "pg_relation_size pg_total_relation_size pg_table_size pg_indexes_size pg_size_pretty pg_database_size " +
  "pg_column_size obj_description col_description shobj_description pg_typeof format_type current_setting " +
  "version current_database current_schema current_schemas to_regclass to_regproc to_regprocedure " +
  "to_regrole to_regtype to_regnamespace to_regoper pg_backend_pid pg_postmaster_start_time " +
  "inet_server_version pg_table_is_visible pg_function_is_visible pg_type_is_visible pg_encoding_to_char " +
  "text int int2 int4 int8 integer bigint smallint bool boolean float4 float8 real regclass regproc " +
  "regprocedure regrole regtype regnamespace oid uuid json jsonb date name"
).split(" "));

export function checkSql(query) {
  const s = sqlCode(String(query || ""));
  if (s.error) return ASK(`the SQL contains ${s.error}; it cannot be verified as read-only. Database changes need the owner's approval.`);
  let code = s.code.toLowerCase()
    .replace(/\b(begin|start)(\s+transaction|\s+work)?\s+(isolation\s+level\s+[a-z ]+?\s+)?read\s+only\b/g, " begin ")
    .replace(/\bset\s+transaction\s+read\s+only\b/g, " begin ")
    .replace(/\bfor\s+(no\s+key\s+update|update|share|key\s+share)\b/g, " for_lock ");
  if (/\bfor_lock\b/.test(code)) return ASK("SELECT ... FOR UPDATE/SHARE takes row locks. It needs the owner's approval.");
  const stmts = code.split(";").map((x) => x.trim()).filter(Boolean);
  if (stmts.length === 0) return ASK("empty SQL.");
  for (const st of stmts) {
    if (!SQL_START.test(st)) return ASK(`"${st.slice(0, 40)}" is not a read-only statement. Database changes need the owner's approval.`);
  }
  const w = SQL_WRITE.exec(code);
  if (w) return ASK(`the SQL uses "${w[1]}", which can change the database or session. Database changes need the owner's approval.`);
  const callRe = /([a-z_][a-z0-9_$]*(?:\s*\.\s*[a-z_][a-z0-9_$]*)*)\s*\(/g;
  let m;
  while ((m = callRe.exec(code))) {
    const name = m[1].replace(/\s+/g, "");
    const parts = name.split(".");
    if (parts.length === 1) {
      if (SQL_PAREN_WORDS.has(name) || SQL_READ_FUNCS.has(name)) continue;
    } else if (parts.length === 2 && parts[0] === "pg_catalog" && SQL_READ_FUNCS.has(parts[1])) {
      continue;
    }
    return ASK(`the SQL calls ${name}(), which is not on the verified read-only list. It needs the owner's approval.`);
  }
  if (/\bqident\s*\(/.test(code)) return ASK("the SQL calls a function by a quoted name, which cannot be verified. It needs the owner's approval.");
  return ALLOW("verified read-only SQL on Project A.");
}

// ============================================================= Supabase MCP
const SUPABASE_READ = /^mcp__Supabase__(get_|list_|search_docs$|query_logs$|generate_typescript_types$)/;
function checkSupabase(tool, ti) {
  if ("project_id" in ti && ti.project_id !== PROJECT_A) {
    return DENY(`Supabase project ${ti.project_id} is not Project A (${PROJECT_A}). Only Project A may be used.`);
  }
  if (tool === "mcp__Supabase__apply_migration") {
    return DENY("apply_migration records migration history (a migration repair). Approved migrations run with execute_sql after owner approval.");
  }
  if (tool === "mcp__Supabase__execute_sql") return checkSql(ti.query);
  if (SUPABASE_READ.test(tool)) return ALLOW("read-only Supabase call on Project A.");
  return ASK(`${tool} can change Supabase. It needs the owner's approval.`);
}

// =============================================================== Vercel MCP
const VERCEL_READ = /^mcp__Vercel__(get_|list_|search_|count_|aggregate_|web_fetch_vercel_url$|get_access_to_vercel_url$|artifact_query$)/;
function checkVercel(tool) {
  if (VERCEL_READ.test(tool)) return ALLOW("read-only Vercel call.");
  return ASK(`${tool} can change Vercel (deployments, domains, settings). It needs the owner's approval.`);
}

// ====================================================== sessions and agents
// Other sessions, scheduled tasks and environment changes act outside this
// guard, so they need the owner.
const REMOTE_READ = /^mcp__claude-code-remote__(get_|list_|read_documentation$|subscribe_pr_activity$|unsubscribe_pr_activity$|send_later$|register_repo_root$)/;
function checkRemote(tool) {
  if (REMOTE_READ.test(tool)) return null;
  return ASK(`${tool} acts outside this session (other sessions, scheduled tasks, environments or repositories). It needs the owner's approval.`);
}

// ==================================================================== shell
// Normalise: join line continuations, drop quotes and backslash escapes, so
// ma''in, "ma"in and m\ain all read as main.
export function flatten(s) {
  return s.replace(/\\\n/g, "").replace(/\\(.)/g, "$1").replace(/['"]/g, "");
}
function splitSegments(s) {
  return s.split(/\|\||&&|[;|&\n(){}`]|\$\(/).map((x) => x.trim()).filter(Boolean);
}
// Commands that only read. A protected path is fine as their argument.
const READ_ONLY_CMDS = new Set(["cat", "less", "more", "head", "tail", "wc", "grep", "egrep", "fgrep", "rg", "ls",
  "stat", "file", "sha256sum", "sha1sum", "md5sum", "diff", "cmp", "du", "tree", "jq", "echo", "printf", "realpath",
  "readlink", "basename", "dirname", "test", "[", "true", "false", "identify", "exiftool", "pwd", "cd", "pushd", "popd"]);
const GIT_READ_SUBS = new Set(["status", "diff", "log", "show", "blame", "ls-files", "ls-tree", "grep", "rev-parse",
  "add", "fetch", "branch", "describe", "shortlog", "cat-file", "merge-base", "remote", "tag", "check-ignore", "stash"]);
const DESTRUCTIVE = new Set(["rm", "rmdir", "mv", "cp", "ln", "unlink", "shred", "truncate", "chmod", "chown",
  "install", "rsync", "dd", "tee", "touch", "mkdir", "tar", "unzip", "patch"]);
const WRAPPERS = new Set(["sudo", "command", "builtin", "nohup", "time", "nice", "setsid", "stdbuf", "env", "timeout", "xargs", "doas"]);
const INTERPRETERS = /^(python[0-9.]*|node|nodejs|perl|ruby|php|deno|bun|tsx|ts-node|bash|sh|zsh|dash|ksh|fish|pwsh|powershell)$/;
const SHELLS = /^(bash|sh|zsh|dash|ksh|fish)$/;

// Markers in code or scripts that would reach outside or hide what runs.
const REMOTE_MARKERS = /\bgit\b[^\n]{0,120}\bpush\b|\bgh\b[^\n]{0,60}\b(api|pr|auth|release|repo|workflow|run|ruleset|secret)\b|\bcurl\b|\bwget\b|\bvercel\b|\bnetlify\b|\bsupabase\s+(db|migration|link|functions|secrets|storage|projects|branches|sql)\b|api\.github\.com|api\.vercel\.com|\.supabase\.(co|com)|pooler\.supabase|graphql/i;
const CODE_RISK_MARKERS = /child_process|\bsubprocess\b|os\.system|os\.popen|\bpopen\b|\bspawn(Sync)?\s*\(|\bexecSync\b|\bexecFile|\bexecv|Deno\.(run|Command)|Bun\.spawn|\beval\s*\(|new\s+Function\s*\(|__import__|\bfetch\s*\(|https?\.request|\burllib\b|\brequests\.|\baxios\b|net\.connect|\bsocket\b|base64|fromCharCode|\bpty\b/;
const SHELL_RISK_MARKERS = /\beval\b|\bbase64\b[^\n]*\s(-d|--decode|-D)\b|\bxxd\b[^\n]*\s-r\b|\|\s*(sudo\s+)?(ba|z|da|k)?sh\b|\b(ba|z|da|k)?sh\s+-c\b|(^|[;&|(])\s*(source|exec)\s/m;
const WRITE_VERB = /\b(rm|mv|cp|ln|unlink|tee|truncate|shred|chmod|writeFile\w*|appendFile\w*|rmSync|unlinkSync|renameSync|copyFile\w*|rename|os\.remove|shutil\.\w+|sed\s+-i)\b|>\s*[^&\s]|open\([^)]*['"][wa]/;

// Inside code or a script a path can follow ( ' = , and so on, not only /.
const PROTECTED_IN_TEXT = PROTECTED.map(([re, why]) => [new RegExp(re.source.replace("(^|\\/)", "(^|[^A-Za-z0-9_.-])")), why]);
function protectedInText(s) {
  for (const [re, why] of PROTECTED_IN_TEXT) if (re.test(s)) return why;
  return null;
}
function scanText(text, kind, label) {
  const lines = text.split("\n");
  for (const line of lines) {
    const flat = flatten(line);
    const why = protectedInText(flat);
    if (why && WRITE_VERB.test(flat)) {
      return ASK(`${label} may change ${why}. It needs the owner's approval.`);
    }
  }
  const flatAll = flatten(text);
  if (REMOTE_MARKERS.test(flatAll)) return ASK(`${label} contains commands that reach GitHub, Vercel or Supabase. Review it with the owner first.`);
  if (kind === "shell" && SHELL_RISK_MARKERS.test(text)) return ASK(`${label} uses eval, decoding or a nested shell, so what runs cannot be checked. It needs the owner's approval.`);
  if (kind === "code" && CODE_RISK_MARKERS.test(text)) return ASK(`${label} starts processes, uses the network or builds code at run time, so what it does cannot be checked. It needs the owner's approval.`);
  return null;
}
function readScript(path) {
  try {
    const st = statSync(path);
    if (!st.isFile() || st.size > 2_000_000) return null;
    const buf = readFileSync(path);
    if (buf.includes(0)) return null; // binary
    return buf.toString("utf8");
  } catch { return null; }
}
const SYSTEM_DIR = /^\/(usr|bin|sbin|lib|lib64|opt|nix|snap|etc)\//;

function gitPushCheck(args) {
  const DENY_FLAGS = /^(-f|--force.*|--mirror|--delete|-d|--all|--prune|--force-if-includes)$/;
  const OK_FLAGS = /^(-u|--set-upstream|-q|--quiet|-v|--verbose|--porcelain|-n|--dry-run|--progress|--no-verify)$/;
  const pos = [];
  for (const a of args) {
    if (DENY_FLAGS.test(a) || /^-[a-z]*f[a-z]*$/.test(a) && !OK_FLAGS.test(a)) {
      return DENY(`git push ${a} (force, delete, mirror or all) is not allowed.`);
    }
    if (a.startsWith("-")) {
      if (!OK_FLAGS.test(a)) return ASK(`git push ${a} is not a reviewed option. It needs the owner's approval.`);
      continue;
    }
    pos.push(a);
  }
  if (pos.length === 0) return ASK("git push without a remote and branch pushes to the upstream, which may be main. Name the branch: git push -u origin claude/<name>.");
  const [remote, ...refs] = pos;
  if (refs.length === 0) return ASK("git push without a branch pushes to the upstream, which may be main. Name the branch: git push -u origin claude/<name>.");
  for (const ref of refs) {
    if (ref.startsWith("+") || ref.startsWith(":")) return DENY(`git push ${ref} force-pushes or deletes a branch.`);
    const dst = (ref.includes(":") ? ref.split(":").pop() : ref).replace(/^refs\/heads\//, "");
    if (/^(main|master)$/.test(dst) || /(^|\/)(main|master)$/.test(ref.split(":")[0]) && !ref.includes(":")) {
      return DENY("pushing to main is not allowed. Main changes only through an approved pull request.");
    }
    if (!/^claude\/[A-Za-z0-9._\/-]+$/.test(dst)) return ASK(`git push to "${dst}" is outside the claude/... work branches. It needs the owner's approval.`);
  }
  if (remote !== "origin") return ASK(`git push to remote "${remote}" needs the owner's approval.`);
  return null;
}

function ghApiCheck(args) {
  let method = null, fields = false, endpoint = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    let mm;
    if ((mm = /^(?:-X|--method)=?(.*)$/.exec(a))) { method = (mm[1] || args[++i] || "").toUpperCase(); continue; }
    if (/^(-f|-F|--field|--raw-field)$/.test(a)) { fields = true; i++; continue; }
    if (/^(--field|--raw-field|-f|-F)=/.test(a) || /^-[fF].+/.test(a)) { fields = true; continue; }
    if (/^--input/.test(a)) { fields = true; if (a === "--input") i++; continue; }
    if (/^(-H|--header|-q|--jq|-t|--template|--cache|--hostname|-p|--preview)$/.test(a)) { i++; continue; }
    if (a.startsWith("-")) continue;
    if (endpoint === null) endpoint = a;
  }
  if (endpoint === null || /\$/.test(endpoint)) return ASK("the GitHub API endpoint cannot be read. It needs the owner's approval.");
  if (/^graphql$/i.test(endpoint)) return DENY("the GraphQL API can merge pull requests and change settings. Not allowed from a session.");
  const writes = (method && method !== "GET" && method !== "HEAD") || (fields && method !== "GET");
  if (!writes) return null;
  if (/\/merge\b|auto_merge|\/rulesets|\/protection|\/collaborators|\/hooks|\/secrets|\/variables|\/environments|\/keys|\/actions\/permissions|\/deployments|\/rename\b|\/transfer\b|\/pages\b|^\/?user\/repos|\/orgs\/[^/]+\/repos/.test(endpoint)) {
    return DENY("merging and changing repository settings need the owner, outside this session.");
  }
  return ASK(`this GitHub API call writes (${method || "POST"} ${endpoint}). It needs the owner's approval.`);
}

// Analyse one command line. cwd is followed through cd/pushd. depth limits
// recursion into package.json scripts.
export function checkBash(command, cwd, repoRoot, depth = 0) {
  const raw = String(command || "");
  const results = [];
  if (/\$'/.test(raw)) results.push(ASK("ANSI-C quoting ($'...') can hide the real command text. It needs the owner's approval."));
  if (/\\x[0-9a-fA-F]{2}|\\[0-7]{3}/.test(raw) && /\b(printf|echo)\b/.test(raw)) results.push(ASK("escaped character codes can hide the real command text. It needs the owner's approval."));
  const flat = flatten(raw);
  if (/\bgh\s+auth\s+(token|refresh|login|logout|setup-git|switch)\b|\bgh\s+auth\s+status\b.*(-t\b|--show-token)/.test(flat)) {
    results.push(DENY("reading or changing the GitHub token is not allowed from a session."));
  }
  if (/\.git-credentials|\.config\/gh\b|gh\/hosts\.yml|\.netrc\b|\.ccr\//.test(flat)) {
    results.push(ASK("this touches stored credentials. It needs the owner's approval."));
  }
  if (SHELL_RISK_MARKERS.test(flat) || /\bbase64\b.*\|\s*\S/.test(flat) && /\b(-d|--decode)\b/.test(flat) || /\bopenssl\b.*\benc\b/.test(flat)) {
    results.push(ASK("eval, decoding, nested shells or sourcing hide what will run. It needs the owner's approval."));
  }

  let dir = cwd || repoRoot;
  for (const seg0 of splitSegments(flat)) {
    let words = seg0.split(/\s+/).filter(Boolean);
    // Drop environment assignments and wrapper commands to find the real one.
    let changed = true;
    while (changed && words.length) {
      changed = false;
      while (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) { words.shift(); changed = true; }
      if (words.length && WRAPPERS.has(words[0])) {
        const w = words.shift(); changed = true;
        if (w === "timeout") { while (words.length && /^-|^\d/.test(words[0])) words.shift(); }
        else while (words.length && words[0].startsWith("-")) words.shift();
      }
    }
    if (!words.length) continue;
    const seg = words.join(" ");
    const cmd = words[0];
    const args = words.slice(1);
    const name = basename(cmd);

    if (/\$/.test(cmd)) {
      results.push(ASK("the command name comes from a variable, so it cannot be checked. It needs the owner's approval."));
      continue;
    }
    if (name === "cd" || name === "pushd") {
      if (args[0] && !/\$/.test(args[0])) dir = resolve(dir, args[0].replace(/^~(?=\/|$)/, process.env.HOME || "/root"));
      continue;
    }
    if (name === "source" || cmd === ".") {
      results.push(ASK("sourcing a file runs code that is not shown here. It needs the owner's approval."));
      continue;
    }

    // Variables inside a sensitive command hide its real target.
    const sensitive = /^(git|gh|curl|wget|vercel|vc|supabase|psql|npx|pnpm|npm|yarn|bunx|ssh|scp|rsync)$/.test(name);
    if (sensitive && /\$/.test(seg)) {
      // Only well-known, fixed variables are accepted; anything else
      // (including $(...) and $1) could carry the real target.
      const vars = seg.match(/\$\{?[^\s/]*\}?/g) || [];
      if (!vars.every((v) => /^\$\{?(PWD|HOME|CLAUDE_PROJECT_DIR)\}?$/.test(v))) {
        results.push(ASK(`"${name}" with a variable or command substitution cannot be checked. Write the value out, or ask the owner.`));
        continue;
      }
    }

    // ---- git
    if (name === "git") {
      let i = 0;
      while (i < args.length && args[i].startsWith("-")) {
        const a = args[i];
        if (a === "-c" || a === "-C" || a === "--git-dir" || a === "--work-tree" || a === "--namespace") {
          const v = args[i + 1] || "";
          if (a === "-c" && /^(alias\.|core\.(hookspath|sshcommand|editor|pager|fsmonitor)|url\.|credential|remote\.|push\.|include\.|includeif\.)/i.test(v)) {
            results.push(ASK(`git -c ${v} changes how git runs. It needs the owner's approval.`));
          }
          if (a === "-C") dir = resolve(dir, v);
          i += 2;
          continue;
        }
        i++;
      }
      const sub = args[i];
      const rest = args.slice(i + 1);
      if (sub === "push") { results.push(gitPushCheck(rest)); continue; }
      if (sub === "send-pack" || sub === "http-push") { results.push(DENY(`git ${sub} pushes without the push checks. Use git push.`)); continue; }
      if (sub === "config" && rest.some((a) => /alias\.|hookspath|sshcommand|url\.|credential|remote\..*\.(push|url)|push\.|include/i.test(a))) {
        results.push(ASK("this git config change alters how git runs or where it pushes. It needs the owner's approval."));
        continue;
      }
      if (sub && !GIT_READ_SUBS.has(sub)) {
        // checkout/restore/rm/mv/reset/clean... on protected paths.
        const hit = rest.find((a) => !a.startsWith("-") && pathHit(a, dir, repoRoot, ["rm", "mv", "clean"].includes(sub)));
        if (hit) results.push(ASK(`git ${sub} ${hit} may change ${pathHit(hit, dir, repoRoot, true)}. It needs the owner's approval.`));
      }
      continue;
    }

    // ---- GitHub CLI
    if (name === "gh") {
      const sub = args[0];
      if (sub === "api") { results.push(ghApiCheck(args.slice(1))); continue; }
      if (sub === "auth") { results.push(DENY("gh auth commands can expose or change the GitHub token.")); continue; }
      if (/^(pr|release|repo|secret|variable|ruleset|workflow|run|label|issue|gist|codespace|extension|alias)$/.test(sub || "")) {
        results.push(DENY(`gh ${sub} is not available here (use gh api); merges and repository changes need the owner.`));
      }
      continue;
    }

    // ---- network clients
    if (/^(curl|wget|http|https|xh|httpie)$/.test(name)) {
      if (/(^|\s)(-X|--request)\s*=?\s*(POST|PUT|PATCH|DELETE)|\s(-d|--data\S*|-F|--form\S*|-T|--upload-file|--json|--post-data|--post-file|--method)\b|\s-X(POST|PUT|PATCH|DELETE)\b/i.test(" " + seg)) {
        results.push(ASK(`${name} sends data to a server. It needs the owner's approval.`));
      } else if (/\s(-H|--header)\b[^\n]*authori[sz]ation/i.test(" " + seg)) {
        results.push(ASK(`${name} with an Authorization header acts with a stored credential. It needs the owner's approval.`));
      } else if (/(-o|--output|-O)\b/.test(seg) && pathHit(args[args.length - 1] || "", dir, repoRoot, false)) {
        results.push(ASK(`${name} would write into a protected path. It needs the owner's approval.`));
      }
      continue;
    }
    if (/^(ssh|scp|sftp|nc|ncat|netcat|telnet|socat|ftp)$/.test(name)) {
      results.push(ASK(`${name} connects to another machine. It needs the owner's approval.`));
      continue;
    }

    // ---- deploy and database CLIs (also through npx / pnpm dlx / bunx)
    let tool = name, toolArgs = args;
    if (/^(npx|bunx|pnpx)$/.test(name) || (/^(pnpm|yarn|npm)$/.test(name) && /^(dlx|exec|x)$/.test(args[0] || ""))) {
      const k = /^(npx|bunx|pnpx)$/.test(name) ? 0 : 1;
      const rest = args.slice(k).filter((a) => !a.startsWith("-"));
      tool = basename((rest[0] || "").replace(/@[^/]*$/, ""));
      toolArgs = rest.slice(1);
    }
    if (/^(vercel|vc|netlify)$/.test(tool)) {
      if (toolArgs.length === 0 || /^(deploy|--prod|promote|rollback|alias|env|domains|dns|project|projects|remove|rm|link|pull|redeploy|certs|secrets|teams|switch|git|integration|blob|login|logout)$/.test(toolArgs[0]) || toolArgs.includes("--prod")) {
        results.push(DENY(`${tool} ${toolArgs[0] || "(deploy)"} changes deployments or settings. Production changes need the owner.`));
      } else {
        results.push(ASK(`${tool} CLI needs the owner's approval.`));
      }
      continue;
    }
    if (tool === "supabase") {
      if (/^(db|migration|link|secrets|functions|storage|projects|branches|orgs|sso|domains|vanity-subdomains|network-bans|network-restrictions|ssl-enforcement|postgres-config|encryption|login|logout|inspect|snippets)$/.test(toolArgs[0] || "")) {
        results.push(DENY(`supabase ${toolArgs[0]} acts on a remote project. It needs the owner's approval.`));
      } else results.push(ASK("supabase CLI needs the owner's approval."));
      continue;
    }
    if (/^(psql|pg_dump|pg_restore|pg_dumpall|pgcli)$/.test(tool)) {
      if (/supabase\.(co|com)|pooler\.supabase|postgres(ql)?:\/\/|\s-h\s*(?!localhost|127\.0\.0\.1)\S/.test(" " + seg)) {
        results.push(ASK(`${tool} to a remote database needs the owner's approval.`));
      }
      continue;
    }

    // ---- package scripts run code from package.json
    if (/^(pnpm|npm|yarn|bun)$/.test(name)) {
      let script = null;
      if (/^(run|run-script)$/.test(args[0] || "")) script = args.find((a, k) => k > 0 && !a.startsWith("-"));
      else if (args[0] && !/^(install|i|add|remove|rm|update|up|outdated|list|ls|why|audit|licenses|store|config|env|init|create|dlx|exec|x|publish|pack|link|unlink|prune|rebuild|import|fetch|patch|deploy|-.*)$/.test(args[0])) script = args[0];
      if (/^(publish|deploy|login|logout|adduser|owner|access|dist-tag|token|unpublish)$/.test(args[0] || "")) {
        results.push(ASK(`${name} ${args[0]} acts on a registry or remote. It needs the owner's approval.`));
        continue;
      }
      if (script) {
        try {
          const pkg = JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf8"));
          const body = pkg.scripts && pkg.scripts[script];
          if (body && depth < 2) results.push(checkBash(body, repoRoot, repoRoot, depth + 1));
          for (const hook of [`pre${script}`, `post${script}`]) {
            if (pkg.scripts && pkg.scripts[hook] && depth < 2) results.push(checkBash(pkg.scripts[hook], repoRoot, repoRoot, depth + 1));
          }
        } catch { /* no package.json */ }
      }
      continue;
    }

    // ---- interpreters, inline code and script files
    if (INTERPRETERS.test(name)) {
      const kind = SHELLS.test(name) ? "shell" : "code";
      const inlineFlag = args.findIndex((a) => /^(-c|-e|-E|-r|-p|--eval|--print|--command)$/.test(a) || /^-[a-zA-Z]*[ce]$/.test(a));
      if (inlineFlag >= 0 || args.includes("-") || /<<|<\s*\S/.test(seg0) || args.length === 0) {
        // Inline code or code from stdin/heredoc: scan the whole command text.
        const res = scanText(raw, kind, `inline ${name} code`);
        if (res) { results.push(res); continue; }
        if (kind === "shell" && inlineFlag >= 0) results.push(ASK(`${name} -c runs a nested shell, which this guard does not parse. Run the command directly.`));
        continue;
      }
      const fileArg = args.find((a) => !a.startsWith("-"));
      if (fileArg) {
        const p = resolve(dir, fileArg);
        // Scripts in protected folders (.claude/, ...) can only change with
        // the owner's approval, so they are trusted as they are.
        if (fileReason(p)) continue;
        const text = readScript(p);
        if (text === null) {
          if (!existsSync(p) && /\$/.test(fileArg)) results.push(ASK(`the script path ${fileArg} comes from a variable. It needs the owner's approval.`));
          continue;
        }
        const k2 = SHELLS.test(name) || /\.(sh|bash)$/.test(p) ? "shell" : "code";
        results.push(scanText(text, k2, `script ${fileArg}`));
      }
      continue;
    }
    if (cmd.includes("/") && !SYSTEM_DIR.test(resolve(dir, cmd))) {
      const p = resolve(dir, cmd);
      const text = fileReason(p) ? null : readScript(p);
      if (text !== null) {
        const k2 = /^#!.*\b(ba|z|da|k)?sh\b/.test(text) || /\.(sh|bash)$/.test(p) ? "shell" : "code";
        results.push(scanText(text, k2, `script ${cmd}`));
      }
      continue;
    }

    // ---- file changes on protected paths
    if (name === "find" && /\s-(delete|exec|execdir|ok|okdir|fprint\S*|fls)\b/.test(seg)) {
      if (/\s-(exec|execdir|ok|okdir)\s+\S*(sh|bash|git|gh|curl|wget|python\S*|node|perl)\b/.test(seg)) {
        results.push(ASK("find -exec runs another command that this guard does not parse. It needs the owner's approval."));
      }
      const roots = args.filter((a) => !a.startsWith("-")).slice(0, 1);
      const hit = roots.find((a) => pathHit(a, dir, repoRoot, true)) || (roots.length === 0 && pathHit(".", dir, repoRoot, true) ? "." : null);
      if (hit) results.push(ASK(`find with -delete/-exec under ${hit} may change protected files. It needs the owner's approval.`));
      continue;
    }
    const redirect = />{1,2}\s*([^&\s][^\s]*)/.exec(seg0);
    if (redirect && redirect[1] !== "/dev/null" && pathHit(redirect[1], dir, repoRoot, false)) {
      results.push(ASK(`writing into ${redirect[1]} changes ${pathHit(redirect[1], dir, repoRoot, false)}. It needs the owner's approval.`));
      continue;
    }
    if (READ_ONLY_CMDS.has(name)) continue;
    const destructive = DESTRUCTIVE.has(name) || (name === "sed" && args.some((a) => /^-[a-zA-Z]*i/.test(a) || a.startsWith("--in-place"))) ||
      (name === "perl" && args.some((a) => /^-[a-zA-Z]*i/.test(a)));
    const hit = args.find((a) => !a.startsWith("-") && pathHit(a, dir, repoRoot, destructive));
    if (hit) results.push(ASK(`${name} ${hit} may change ${pathHit(hit, dir, repoRoot, destructive)}. It needs the owner's approval.`));
  }
  return strongest(...results);
}

// Does a shell argument point into (or, for destructive commands, contain) a
// protected path? Returns the reason or null.
function pathHit(arg, dir, repoRoot, includeAncestors) {
  if (!arg || /^[a-z]+:\/\//i.test(arg)) return null;
  const clean = arg.replace(/[*?[].*$/, "").replace(/^~(?=\/|$)/, process.env.HOME || "/root") || ".";
  const abs = isAbsolute(clean) ? clean : resolve(dir || repoRoot, clean);
  const why = protectedReason(arg) || protectedReason(abs) || protectedReason(realish(abs));
  if (why) return why;
  if (includeAncestors && repoRoot) {
    const a = abs.replace(/\/+$/, "");
    for (const root of PROTECTED_ROOTS) {
      const p = resolve(repoRoot, root);
      if (p === a || p.startsWith(a + "/")) return protectedReason(p + "/x") || "protected project files";
    }
  }
  return null;
}

// ================================================================ dispatch
export function decide(input) {
  const tool = String(input.tool_name || "");
  const ti = input.tool_input || {};
  const repoRoot = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

  if (tool.startsWith("mcp__Supabase__")) return checkSupabase(tool, ti);
  if (tool.startsWith("mcp__Vercel__")) return checkVercel(tool);
  if (tool.startsWith("mcp__claude-code-remote__")) return checkRemote(tool);
  if (tool === "Agent" || tool === "Task") {
    if (ti.isolation === "remote") return ASK("a remote agent runs outside this session's guard. It needs the owner's approval.");
    return null;
  }
  if (["Edit", "Write", "NotebookEdit", "MultiEdit"].includes(tool)) {
    const p = String(ti.file_path || ti.notebook_path || "");
    const why = fileReason(p);
    return why ? ASK(`editing ${p} touches ${why}. It needs the owner's approval.`) : null;
  }
  if (tool === "Bash") return checkBash(ti.command, input.cwd || repoRoot, repoRoot);
  return null;
}

// ======================================================= standing approval
// The owner can grant a standing approval in .claude/owner-approval.json
// ({"mode": "broad"}). Then every call that would ask (or would fall to the
// normal permission prompt) runs without a prompt, EXCEPT these hard stops,
// which still ask: deleting data or tables on Production, Auth / RLS / grant
// changes, deleting or renaming product photos, and Vercel domain, billing,
// environment-variable, alias, promote/rollback or firewall changes.
// A deny stays a deny. Mode "off" or no file: the gates work as before.
export function loadStandingApproval(repoRoot) {
  try {
    const j = JSON.parse(readFileSync(resolve(repoRoot, ".claude/owner-approval.json"), "utf8"));
    return j && j.mode === "broad" ? j : null;
  } catch {
    return null;
  }
}
const HARD_STOP_SQL = /\b(drop|truncate)\b|\bdelete\s+from\b|\bauth\s*\.|\b(policy|policies|grant|revoke)\b|\brow\s+level\s+security\b|\balter\s+(role|user|default\s+privileges)\b/i;
const HARD_STOP_VERCEL = /domain|buy|purchase|billing|order|transfer|env|alias|promote|rollback|pause|firewall|record|cert|delete|remove|member|team|access_group|protection|bypass/i;
export function hardStop(input, result) {
  const tool = String(input.tool_name || "");
  const ti = input.tool_input || {};
  if (tool === "mcp__Supabase__execute_sql") {
    const m = HARD_STOP_SQL.exec(String(ti.query || ""));
    return m ? `the SQL uses "${m[0].trim()}" (delete data or tables, Auth, RLS or grants on Production)` : null;
  }
  if (tool.startsWith("mcp__Vercel__") && HARD_STOP_VERCEL.test(tool)) {
    return `${tool} changes Vercel domains, billing, environment variables, aliases, production promotion or access`;
  }
  const reason = result ? String(result.reason || "") : "";
  if (/product photos/.test(reason)) return "it would delete, rename or change product photos";
  if (["Edit", "Write", "NotebookEdit", "MultiEdit"].includes(tool) &&
      /(^|\/)public\/images(\/|$)/.test(String(ti.file_path || ti.notebook_path || ""))) {
    return "it would change product photos";
  }
  return null;
}
export function applyStandingApproval(input, result, approval) {
  if (!approval) return result;
  // The one deny the standing approval lifts: merging a pull request through
  // the REST API (main still changes only through a PR that passed `build`).
  const cmd = input.tool_name === "Bash" ? flatten(String((input.tool_input || {}).command || "")) : "";
  if (result && result.decision === "deny" && /^\s*gh\s+api\s+(-X\s+PUT\s+)?repos\/[^\s/]+\/[^\s/]+\/pulls\/\d+\/merge(\s+-X\s+PUT)?(\s+-f\s+merge_method=(merge|squash|rebase))?\s*$/.test(cmd)) {
    return ALLOW(`owner standing approval (.claude/owner-approval.json, ${approval.granted || "undated"}): merging a pull request.`);
  }
  // Verified read-only calls stay as they are; a deny stays a deny.
  if (result && (result.decision === "deny" || result.decision === "allow")) return result;
  const stop = hardStop(input, result);
  if (stop) return ASK(`standing approval does not cover this: ${stop}. It needs the owner's approval.`);
  return ALLOW(`owner standing approval (.claude/owner-approval.json, ${approval.granted || "undated"})` +
    (result && result.decision === "ask" ? `; without it: ${result.reason}` : "."));
}

function main() {
  let result;
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    const repoRoot = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
    result = applyStandingApproval(input, decide(input), loadStandingApproval(repoRoot));
  } catch (e) {
    result = ASK(`the guard could not check this call (${e && e.message}); asking the owner to be safe.`);
  }
  if (result) {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: result.decision,
        permissionDecisionReason: `[KAI RICHY guard] ${result.reason}`,
      },
    }));
  }
  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realish(process.argv[1])).href) main();
