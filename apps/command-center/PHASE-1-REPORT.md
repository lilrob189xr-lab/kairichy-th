# PHASE-1-REPORT.md

**Overall: WARNING.** Everything buildable and testable in this environment passes. Several acceptance items cannot be proven here and need the owner's accounts (listed under "Not proven"). Phase 1 is therefore **not claimed complete**.

Date: 2026-12-19. Branch: `claude/dazzling-newton-zdwxnw`. Owner approval: Gate 2, Option A (in-repo `apps/command-center`).

## Results (all run in this environment)
| Item | Result | Evidence |
|---|---|---|
| Typecheck | PASS | `pnpm typecheck` (strict, `noUncheckedIndexedAccess`), 0 errors |
| Lint | PASS | `pnpm lint` (eslint flat config + no-website-imports rule), 0 errors, 0 warnings |
| Unit / integration / security tests | PASS 48/48 | `pnpm test` (vitest): approvals 10, execution 10, Grok client 7, orchestrator and config 13, auth boundary 8 |
| Production build | PASS | `next build`, 7 routes + 6 API routes |
| Secrets in client bundle | PASS | `scripts/scan-bundle.mjs`: 30 client assets, no service role, API key, secret names or xAI endpoint |
| Database: RLS, immutability, constraints | PASS 47 checks | `pnpm test:rls` (Docker postgres:17): RLS enabled and forced on 14 tables, anon zero access, owner A cannot read org B, non-owner sees nothing, browser role cannot write or read `secret_ciphertext`, approval payload/hash/signature/expiry immutable, state machine, forbidden actions rejected by DB, audit append-only (UPDATE/DELETE/TRUNCATE blocked even for table owner), chain gaps/forks rejected, service_role has no TRUNCATE |
| Duplicate execution (database) | PASS | 20 parallel psql sessions claim one key: exactly 1 succeeds, 1 row |
| Duplicate execution (application) | PASS | 20 parallel `executeApproved` calls: exactly 1 executes |
| Rollback + re-apply | PASS | down file removes all 14 tables and `private` schema; migration re-applies cleanly |
| Unapproved actions cannot execute | PASS | tests: pending, rejected, superseded, expired, tampered payload, revoked owner, disabled agent all blocked |
| Unauthorized access | PASS | smoke test on built app: `/`, `/tasks`, `/approvals`, `/audit` redirect to `/login`; API without session 401; cross-origin POST 403 |
| Prompt injection | PASS (simulated) | a model that "obeys" hostile content and proposes `ads.budget.increase` and `content.publish` is rejected in code; hostile text stays inside `<untrusted_data>` and cannot close the tag |
| API failure handling | PASS | Grok 429/5xx retry then fail, 401 no retry, timeout, network error, non-JSON, wrong shape, oversize; orchestrator marks task failed |
| **Website unchanged** | PASS | see below |

## Website protection evidence
- `git diff origin/main` outside `apps/command-center/`: **`tsconfig.json` (1 line: `"apps"` added to `exclude`)** and the new `.github/workflows/command-center-ci.yml`. `scripts/verify-website-untouched.mjs` asserts exactly this, no deletions or renames, and no imports of website code: all PASS.
- Proof the exclude is needed and works: a deliberate type error in `apps/command-center/src/_probe.ts` (temporary, removed) was caught by the website `pnpm typecheck` **without** the exclude (1 error) and ignored **with** it (0 errors).
- Website build comparison: baseline captured before any change (55 routes). After the change, with the Command Center present: route table **identical (55/55)**; rendered HTML of all **97 pages identical** to a pristine build of `origin/main` once script tags and chunk hashes are removed. Control: two builds of pristine `origin/main` also compare identical (0/97), so the method is sound. Raw byte hashes differ between *any* two builds (webpack chunk ids), so byte equality was not used.
- Website `package.json`, `pnpm-lock.yaml`, `next.config.mjs`, `ci.yml`, `src/**`, `public/**`, `supabase/**`, `.claude/**`, `CLAUDE.md`: not modified.
- Website `pnpm typecheck` and `pnpm build` pass with the Command Center present.

## Phase 1 requirements map
P1-01 isolation ✔ · P1-02 Next.js app ✔ · P1-03 Supabase config + migration ✔ (files, **not applied**) · P1-04 owner auth ✔ code, **untested against real Supabase** · P1-05 Grok client ✔ (mocked) · P1-06 orchestrator ✔ · P1-07 four agents ✔ · P1-08 tasks ✔ · P1-09 memory ✔ · P1-10 approval engine ✔ · P1-11 permission re-check ✔ · P1-12 idempotency ✔ · P1-13 audit ✔ · P1-14 monitoring ✔ (structured redacting logger, `/api/health`, error paths) · P1-15 tests ✔.

## Not proven (needs owner accounts or approvals)
1. **Live Grok call.** Only a mocked server was tested. `api.x.ai` is not reachable from this environment; the model name and any structured-output specifics are unverified.
2. **Real Supabase Auth.** Email + TOTP (aal2) login and `getOwnerSession` were not run against a real project. Only the logic around it is tested (session mocked).
3. **The migration was not applied to any Supabase project.** It was tested on a throwaway Postgres 17 with stubbed `auth`/roles imitating Supabase; real Supabase differences (default privileges, `auth.uid()` implementation) are plausible. Supabase Advisors have not been run.
4. **`SupabaseStore`** (PostgREST implementation) has no automated tests; the in-memory store used by unit tests mirrors its contract but is not the same code. First real run is the risk point.
5. **Separate Vercel project / Root Directory build** not created or tested (owner-only). The `next build` of the module from its own folder passes locally.
6. **Website Vercel project**: Ignored Build Step not set (owner setting). Until set, a merge to `main` redeploys the website with identical output.
7. **UI** was smoke-tested by HTTP only (redirects, headers, login page 200). No browser screenshots at desktop and mobile sizes; layout is CSS-only responsive but unverified visually. The login/TOTP forms were not exercised.
8. No full-history secret scan; `pnpm audit` not run.
9. CI workflow `command-center-ci.yml` has not run on GitHub yet.

## Known limitations / decisions
- Extra 14th table `org_owners` (needed to define owners); the directive listed 13.
- Daily token counter is a settings counter, not atomic across concurrent runs (cap can be overshot slightly). Acceptable for Phase 1; noted.
- Execution is triggered by an owner click (`/api/approvals/[id]/execute`), not by a background worker. n8n is not integrated.
- `connected_accounts.secret_ciphertext` exists but is unused; no encryption code is shipped, so `ENCRYPTION_KEY` is validated but unused in Phase 1.
- CODEOWNERS not added (decision D7 was not answered).

## Next steps that need the owner
Create Supabase project and apply `0001_cc_core.sql` (guard: separate approval), create the Vercel project (Root Directory `apps/command-center`), set secrets, set the website's Ignored Build Step, allow `api.x.ai` for a live test. See `DEPLOYMENT-GUIDE.md`.
