#!/usr/bin/env bash
# KAI RICHY: run every local check and print one PASS / WARNING / FAIL table.
#
#   bash .claude/scripts/verify.sh          # everything
#   bash .claude/scripts/verify.sh --quick  # skip the slow Docker database tests
#
# Read-only for the outside world: it builds and tests locally. The build reads
# the public catalog from Supabase Project A (anon, read only); it never writes
# to Supabase, Vercel or GitHub. Exit code 1 if any check FAILs.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"

QUICK=0; [ "${1:-}" = "--quick" ] && QUICK=1
LOG="$(mktemp -d)"
declare -a ROWS
fails=0; warns=0

row() { ROWS+=("$(printf '%-8s %-34s %s' "$1" "$2" "$3")"); }

check() { # name command...
  local name="$1"; shift
  local f="$LOG/$(echo "$name" | tr -c 'a-zA-Z0-9' '_').log"
  if "$@" >"$f" 2>&1; then
    row PASS "$name" "$(tail -n 1 "$f" | cut -c1-90)"
  else
    fails=$((fails + 1)); row FAIL "$name" "log: $f"
    echo "---- $name (last 30 lines) ----"; tail -n 30 "$f"
  fi
}
warn() { warns=$((warns + 1)); row WARNING "$1" "$2"; }

echo "KAI RICHY verify  (git $(git rev-parse --short HEAD) on $(git branch --show-current))"

check "approval guard tests"           node .claude/hooks/guard.test.mjs
check "dependencies (frozen lockfile)" pnpm install --frozen-lockfile
check "typecheck"                      pnpm typecheck
# The build reads the catalog from Supabase (B1); Node fetch only uses HTTPS_PROXY with this flag.
check "build (next build)"             env NODE_USE_ENV_PROXY=1 pnpm build
check "seed matches src/data"          node supabase/scripts/build-catalog-seed.mjs --check
check "admin UI rules"                 node supabase/scripts/check-admin-rules.mjs
check "SEO helpers (gold stamp, meta)"  node supabase/scripts/check-seo-helpers.mjs

if [ -f scripts/validate-catalog.cjs ]; then
  check "catalog validation" pnpm validate:catalog
else
  warn "catalog validation" "skipped: scripts/validate-catalog.cjs is missing (pre-existing)"
fi

if [ "$QUICK" = 1 ]; then
  warn "database tests" "skipped (--quick)"
elif docker info >/dev/null 2>&1; then
  check "db tests 0001 security"  bash supabase/tests/0001_security_baseline.test.sh
  check "db tests 0002 catalog"   bash supabase/tests/0002_catalog_schema.test.sh
else
  warn "database tests" "skipped: Docker is not running"
fi

# Diff hygiene: no secrets, no deleted or renamed photos, no stray files.
base="$(git merge-base HEAD origin/main 2>/dev/null || echo HEAD)"
changes="$( { git diff --name-status "$base"; git diff --name-status --cached; git ls-files --others --exclude-standard | sed 's/^/??\t/'; } | sort -u)"
if echo "$changes" | grep -qE '^(D|R[0-9]*)\s+public/images/'; then
  fails=$((fails + 1)); row FAIL "photos unchanged" "a photo was deleted or renamed"
else
  row PASS "photos unchanged" "no photo deleted or renamed since origin/main"
fi
if echo "$changes" | grep -qE '\s(\.env($|\.)|.*\.pem$|.*credentials.*\.json$)'; then
  fails=$((fails + 1)); row FAIL "no secret files" "a secret-looking file is in the change"
else
  row PASS "no secret files" "none in the change"
fi
n="$(echo "$changes" | grep -c . || true)"
row INFO "changed files vs origin/main" "$n"

echo
echo "RESULT   CHECK                              DETAIL"
printf '%s\n' "${ROWS[@]}"
echo
if [ "$fails" -gt 0 ]; then echo "OVERALL: FAIL ($fails failed, $warns warnings)"; exit 1
elif [ "$warns" -gt 0 ]; then echo "OVERALL: PASS with $warns WARNING(s)"
else echo "OVERALL: PASS"; fi
