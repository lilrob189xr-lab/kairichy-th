#!/usr/bin/env node
// KAI RICHY approval guard: a Claude Code PreToolUse hook.
//
// Lets Claude work on its own for low-risk steps, and stops it at the steps
// the owner must approve. For each tool call it answers one of:
//   deny  - never allowed from a session (no prompt, the call is blocked)
//   ask   - the owner must approve this exact call (forces a prompt even in Auto mode)
//   allow - known read-only call, runs without a prompt
//   (no answer) - normal permission rules apply
//
// Fails safe: if the input cannot be read, the call is sent to the owner (ask).
// Remove this file and its entry in .claude/settings.json to undo it.
import { readFileSync } from "node:fs";

const PROJECT_A = "waaspffxykxvoxgdmplt";

function out(decision, reason) {
  if (!decision) process.exit(0);
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: decision,
      permissionDecisionReason: `[KAI RICHY guard] ${reason}`,
    },
  }));
  process.exit(0);
}

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  out("ask", "could not read the tool call; asking the owner to be safe.");
}
const tool = String(input.tool_name || "");
const ti = input.tool_input || {};

// ---------------------------------------------------------------- Supabase
// Writes go through execute_sql with explicit owner approval. apply_migration
// also records migration history (that is a migration repair): never from here.
const SUPABASE_READ = /^mcp__Supabase__(get_|list_|search_docs$|query_logs$|generate_typescript_types$)/;
const WRITE_SQL = /\b(insert|update|delete|merge|upsert|truncate|alter|create|drop|grant|revoke|comment\s+on|copy|call|do|vacuum|reindex|cluster|refresh|lock|security\s+label|reassign|import|listen|notify|prepare|execute|set\s+role|set\s+session|reset|discard|checkpoint|load|nextval|setval|set_config|pg_terminate_backend|pg_cancel_backend|dblink|lo_\w+|pg_read\w*|pg_ls_dir)\b/i;

// Remove comments and quoted text so keywords inside data are not counted.
function sqlCode(q) {
  return q
    .replace(/\$([A-Za-z_]\w*)?\$[\s\S]*?\$\1\$/g, " $$body$$ ")
    .replace(/'(?:[^']|'')*'/g, " '' ")
    .replace(/"(?:[^"]|"")*"/g, " ident ")
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ");
}

if (tool.startsWith("mcp__Supabase__")) {
  if ("project_id" in ti && ti.project_id !== PROJECT_A) {
    out("deny", `Supabase project ${ti.project_id} is not Project A (${PROJECT_A}). Only Project A may be used.`);
  }
  if (tool === "mcp__Supabase__apply_migration") {
    out("deny", "apply_migration records migration history (a migration repair). Apply approved migrations with execute_sql after owner approval instead.");
  }
  if (tool === "mcp__Supabase__execute_sql") {
    const code = sqlCode(String(ti.query || ""));
    const dollar = /\$\$body\$\$/.test(code);
    const stripped = code.replace(/\bbegin\s+transaction\s+read\s+only\b/gi, " ")
      .replace(/\bset\s+transaction\s+read\s+only\b/gi, " ");
    if (dollar || WRITE_SQL.test(stripped)) {
      out("ask", "this SQL may change the database. Database changes need the owner's approval for this exact step.");
    }
    out("allow", "read-only SQL on Project A.");
  }
  if (SUPABASE_READ.test(tool)) out("allow", "read-only Supabase call on Project A.");
  out("ask", `${tool} can change Supabase. It needs the owner's approval.`);
}

// ---------------------------------------------------------------- Vercel
const VERCEL_READ = /^mcp__Vercel__(get_|list_|search_|count_|aggregate_|web_fetch_vercel_url$|get_access_to_vercel_url$|artifact_query$)/;
if (tool.startsWith("mcp__Vercel__")) {
  if (VERCEL_READ.test(tool)) out("allow", "read-only Vercel call.");
  out("ask", `${tool} can change Vercel (deployments, domains, settings). It needs the owner's approval.`);
}

// ---------------------------------------------------------------- Files
// Product data, photos, migrations and this guard need the owner's approval.
const PROTECTED = [
  [/(^|\/)public\/images\//, "product photos (never delete, rename or remap without approval)"],
  [/(^|\/)src\/data\//, "product and category data (owner-confirmed information)"],
  [/(^|\/)supabase\/migrations\//, "database migrations"],
  [/(^|\/)supabase\/rollback\//, "database rollback scripts"],
  [/(^|\/)\.claude\/(settings\.json|hooks\/)/, "the approval guard itself"],
  [/(^|\/)\.github\//, "CI workflows and branch checks"],
];
function protectedReason(p) {
  for (const [re, why] of PROTECTED) if (re.test(p)) return why;
  return null;
}
if (["Edit", "Write", "NotebookEdit", "MultiEdit"].includes(tool)) {
  const p = String(ti.file_path || ti.notebook_path || "");
  const why = protectedReason(p);
  if (why) out("ask", `editing ${p} touches ${why}. It needs the owner's approval.`);
  out(null);
}

// ---------------------------------------------------------------- Shell
if (tool === "Bash") {
  const c = String(ti.command || "");

  // Git: pushing to main, force pushes and remote branch deletes.
  if (/\bgit\b[^\n;&|]*\bpush\b/.test(c)) {
    if (/(\s|:|\/)(main|master)(\s|$)/.test(c.replace(/claude\/\S+/g, "")) ||
        /\s(-f|--force|--force-with-lease|--mirror|--delete|-d)\b/.test(c) || /\s\+\S/.test(c)) {
      out("deny", "pushing to main, force-pushing or deleting a remote branch is not allowed. Merge to main only through an approved pull request.");
    }
  }

  // GitHub API: merges, auto-merge and repository settings are owner-only.
  if (/\bgh\s+api\b/.test(c)) {
    if (/\/merge\b|auto_merge|\/rulesets|\/protection|\/branches\/[^\s/]+\/rename|\/collaborators|\/hooks|\/secrets|\/variables|\/environments|\/keys|\/actions\/permissions|\/deployments/.test(c)) {
      out("deny", "merging and changing repository settings need the owner, outside this session.");
    }
    const writes = /(-X|--method)\s*(POST|PUT|PATCH|DELETE)\b/i.test(c) ||
      (/\s-(f|F)\s|--field|--raw-field|--input/.test(c) && !/(-X|--method)\s*GET\b/i.test(c));
    if (writes) out("ask", "this GitHub API call writes (comment, PR, review...). It needs the owner's approval.");
    out(null);
  }
  if (/\bgh\s+(pr|release|repo|secret|variable|ruleset)\b/.test(c)) {
    out("deny", "gh porcelain commands are not available here; use gh api. Merges and repository settings need the owner.");
  }

  // Deploys and remote database tools.
  if (/\b(vercel|vc)\b[^\n]*\b(deploy|--prod|promote|rollback|alias|env|domains|project|remove|rm)\b/.test(c) || /\bnpx\s+vercel\b/.test(c)) {
    out("deny", "Vercel CLI changes deployments or settings. Production changes need the owner's approval.");
  }
  if (/\bsupabase\b[^\n]*\b(db\s+push|db\s+reset|migration\s+(repair|up|down)|link|secrets|functions\s+deploy|storage|projects|branches)\b/.test(c)) {
    out("deny", "this Supabase CLI command changes a remote project. It needs the owner's approval.");
  }
  if (/\bpsql\b[^\n]*(supabase\.(co|com)|pooler\.supabase)/.test(c) || /postgres(ql)?:\/\/[^\s]*supabase/.test(c)) {
    out("ask", "this connects to a Supabase database directly. It needs the owner's approval.");
  }

  // Deleting, moving or renaming protected files from the shell.
  if (/\b(rm|mv|git\s+rm|git\s+mv|unlink|rename|truncate|shred)\b/.test(c) || /\bsed\s+-i\b|>\s*\S/.test(c)) {
    for (const [re, why] of PROTECTED) {
      const words = c.split(/[\s'"=]+/);
      if (words.some((w) => re.test(w))) {
        out("ask", `this command may change ${why}. It needs the owner's approval.`);
      }
    }
  }
  out(null);
}

out(null);
