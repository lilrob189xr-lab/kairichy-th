# FILES-CHANGED.md

## Existing files modified (2 locations, both approved under Option A)
| File | Change |
|---|---|
| `tsconfig.json` | `"exclude": ["node_modules", "assets-original"]` -> `["node_modules", "assets-original", "apps"]` (1 line) |
| `.github/workflows/command-center-ci.yml` | **new file** (the existing `ci.yml` and its required `build` check are untouched) |

## New (all under `apps/command-center/` unless stated)
- Config: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, `.env.example` (names only), `README.md`
- App: `src/app/{layout,page,globals.css}`, `login/`, `tasks/`, `approvals/`, `agents/`, `audit/`, `settings/`, `api/{health,tasks,tasks/[id]/run,approvals/[id]/decide,approvals/[id]/execute,stop}/route.ts`
- Components/client: `src/components/{Shell,PostButton,NewTask}.tsx`, `src/client/supabase.ts`
- Server: `src/server/{config,core,agents,tools,prompts,llm,orchestrator,approvals,execution,audit,memory,monitoring,store,auth,http}/**`, `runtime.ts`
- Database: `supabase/migrations/0001_cc_core.sql`, `supabase/rollback/0001_cc_core.down.sql`, `supabase/tests/0001_cc_core.test.{sql,sh}`
- Tests: `tests/{helpers,approvals,execution,grok-client,orchestrator,auth-boundary}.test.ts`, `tests/stubs/server-only.ts`
- Scripts: `scripts/scan-bundle.mjs`, `scripts/verify-website-untouched.mjs`
- Docs: `README.md`, `PHASE-1-REPORT.md`, `FILES-CHANGED.md`, `DEPLOYMENT-GUIDE.md`

Deleted: 0. Renamed: 0. Images touched: 0. Website source, data, public assets, Supabase Project A files: untouched.
