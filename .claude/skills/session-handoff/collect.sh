#!/usr/bin/env bash
# KAI RICHY session handoff: print the facts a new session needs, read only.
# It changes nothing: no commit, no push, no GitHub or Vercel writes.
#
#   bash .claude/skills/session-handoff/collect.sh
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
REPO="lilrob189xr-lab/kairichy-th"

echo "## Git"
echo "- branch: $(git branch --show-current)"
echo "- HEAD: $(git rev-parse --short HEAD) $(git log -1 --format=%s)"
git fetch -q origin main 2>/dev/null || true
echo "- origin/main: $(git rev-parse --short origin/main 2>/dev/null || echo unknown)"
up="$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)"
if [ -n "$up" ]; then
  echo "- upstream: $up (unpushed commits: $(git rev-list --count "$up"..HEAD))"
else
  echo "- upstream: none (this branch has never been pushed)"
fi
changes="$(git status --porcelain)"
if [ -n "$changes" ]; then echo "- uncommitted changes:"; echo "$changes" | sed 's/^/    /'; else echo "- uncommitted changes: none"; fi
echo "- files changed vs origin/main:"
git diff --stat origin/main...HEAD 2>/dev/null | sed 's/^/    /'

echo
echo "## Open pull requests from claude/ branches"
if command -v gh >/dev/null 2>&1; then
  gh api "repos/$REPO/pulls?state=open&per_page=50" \
    --jq '.[] | select(.head.ref | startswith("claude/")) | "- #\(.number) \(.head.ref) | \(.title) | \(.html_url)"' 2>&1 \
    || echo "- (could not read pull requests: GitHub access may not be attached to this session)"
else
  echo "- (gh not installed)"
fi
