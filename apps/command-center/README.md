# KAI RICHY AI Command Center (Phase 1)

Independent module inside the KAI RICHY repository. It is **not** part of the website: own `package.json`, own lockfile,
own Next.js app, own Supabase project, own Vercel project, own secrets. It imports nothing from `src/` (enforced by lint and
`scripts/verify-website-untouched.mjs`). The root `tsconfig.json` excludes `apps/` so the website build never compiles it.

## What Phase 1 does
Semi-autonomous: four registered agents (Website SEO, Google Business Profile, Meta Ads, Google Ads) analyse and **propose**.
Nothing with a real-world effect happens without an authenticated owner (Supabase Auth + TOTP aal2) approving that exact payload.
No external platform is connected. The only execution connectors are internal dry-run ones (`noop.dry_run`, `report.draft`, `task.create_followup`).

## Safety model
| Control | Where |
|---|---|
| Hard-deny list (budgets, campaigns, publishing, business data, production website, review replies) | `src/server/core/policy.ts` + DB check constraint |
| Approval bound to payload hash + HMAC signature, expiry, single use | `src/server/approvals/engine.ts` |
| Modified proposal => new request, old superseded | `reviseProposal` |
| Permissions re-checked from DB right before execution | `src/server/execution/executor.ts` |
| Idempotency | unique `idempotency_key` + one job per approval (DB) |
| Emergency STOP (DB flag + `GLOBAL_STOP` env, fail-closed) | `src/server/execution/stop.ts` |
| Append-only, hash-chained audit log | `audit.ts`, triggers in `0001_cc_core.sql` |
| External text is untrusted | `src/server/prompts/prompts.ts` |
| RLS forced; browser roles SELECT only; secrets never in the browser | migration + `scripts/scan-bundle.mjs` |

## Commands (from `apps/command-center`)
```
pnpm install --frozen-lockfile
pnpm verify           # typecheck, lint, tests, build, bundle secret scan
pnpm test:rls         # needs Docker; throwaway Postgres, never touches Supabase
node scripts/verify-website-untouched.mjs origin/main
```
Environment variable names: `.env.example`. Real values only in Vercel (Sensitive) and Supabase dashboards.
