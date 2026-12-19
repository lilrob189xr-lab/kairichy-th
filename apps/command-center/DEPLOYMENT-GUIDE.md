# DEPLOYMENT-GUIDE.md (nothing here has been done; each step is the owner's)

**Rule: do not deploy the Command Center to production and do not touch the website's Vercel project except step 6.**

1. **Review and merge**: a PR from this branch to `main` needs the website `build` check (existing) and `cc-build` / `website-still-builds` (new). Merge is the owner's.
2. **Supabase**: create a NEW project (not Project A). Dashboard: Auth -> disable sign-ups, enable MFA (TOTP). Create your user, enrol TOTP.
3. **Apply the migration** with the SQL editor or CLI: `apps/command-center/supabase/migrations/0001_cc_core.sql`. Then insert your organization and owner row:
   `insert into organizations (name) values ('KAI RICHY') returning id;` then `insert into org_owners (org_id, user_id) values ('<org id>', '<your auth user id>');` then `insert into system_settings (org_id, key, value) values ('<org id>','global_stop','false');`. Run the Supabase Security/Performance Advisors and review them.
4. **xAI**: create a new project and a key with a spend limit. Choose the model id from xAI's current docs.
5. **Vercel**: Add New Project -> same GitHub repo -> **Root Directory `apps/command-center`**, framework Next.js, Node 22. Turn off Production auto-deploy for this project (use Preview only until you decide). Environment variables (Sensitive): `XAI_API_KEY`, `XAI_MODEL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APPROVAL_SECRET` (random 32+ bytes), `ENCRYPTION_KEY` (random 32 bytes). Never reuse any value from the website project.
6. **Website project `kairichytesting`** (optional but recommended): Settings -> Git -> Ignored Build Step so commits that only change `apps/command-center/**` skip the website build.
7. **Verify on the Preview URL**: `/api/health` returns 200; `/login` -> email, password, TOTP; create a task for one agent; run analysis; approve the proposal; execute (dry-run); check `/audit` shows "Hash chain verified"; press STOP and confirm run/approve/execute are blocked.
8. **Rollback**: delete the Vercel project (website unaffected); or `git revert` the merge; or run `rollback/0001_cc_core.down.sql` on the Command Center database (destructive, Command Center project only); revert the `tsconfig.json` line if the module is removed.
