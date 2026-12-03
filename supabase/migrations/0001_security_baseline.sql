-- ============================================================================
-- 0001_security_baseline.sql
-- KAI RICHY, Phase 1: Supabase security preparation
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Applying it needs separate owner approval.
--
-- What it does
--   Removes EXECUTE on public.rls_auto_enable() from PUBLIC, anon and
--   authenticated. This clears Supabase advisor lints 0028 and 0029, which
--   report that the function is callable via /rest/v1/rpc/rls_auto_enable.
--
-- What it does NOT do
--   * It does not drop or change public.rls_auto_enable() itself.
--   * It does not touch the event trigger ensure_rls, which keeps enabling RLS
--     on new tables in schema public. Event trigger functions are called by
--     the server, not through EXECUTE grants, so the trigger keeps working.
--   * It does not touch the event triggers owned by supabase_admin.
--   * It does not revoke from service_role or postgres by name. Note: if the
--     function's ACL is the Postgres default (NULL), service_role's EXECUTE
--     came only through PUBLIC and goes away with it; the owner keeps it.
--   * It creates no tables, buckets, policies or Auth settings.
--
-- Safety
--   * Idempotent: REVOKE of a privilege that is already gone is a no-op, so
--     running this file twice leaves the same state.
--   * If the function does not exist (for example a local stack created
--     without auto-RLS), it logs a NOTICE and changes nothing.
--   * If the function exists but is not an event trigger function, it stops
--     with an error before changing anything.
--   * After revoking it checks the result and raises an error if anon or
--     authenticated can still execute the function, so a partial result
--     rolls back with the migration transaction.
--
-- Rollback: supabase/rollback/0001_security_baseline.down.sql
-- Docs:     docs/supabase-security.md
-- ============================================================================

do $migration$
declare
  fn          regprocedure := to_regprocedure('public.rls_auto_enable()');
  fn_rettype  text;
  fn_secdef   boolean;
  target_role text;
  trg         record;
begin
  if fn is null then
    raise notice '0001_security_baseline: public.rls_auto_enable() not found, nothing to revoke.';
    return;
  end if;

  select p.prorettype::regtype::text, p.prosecdef
    into fn_rettype, fn_secdef
    from pg_catalog.pg_proc p
   where p.oid = fn;

  -- Guard: only act on the function we audited (an event trigger function).
  if fn_rettype is distinct from 'event_trigger' then
    raise exception
      '0001_security_baseline: public.rls_auto_enable() returns %, expected event_trigger. Stopping for review.',
      fn_rettype;
  end if;

  if not fn_secdef then
    raise notice '0001_security_baseline: public.rls_auto_enable() is not SECURITY DEFINER; revoking anyway.';
  end if;

  -- PUBLIC covers the default ACL. anon and authenticated also get explicit
  -- grants from Supabase default privileges, so they are revoked by name.
  execute 'revoke execute on function public.rls_auto_enable() from public';

  foreach target_role in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = target_role) then
      execute format('revoke execute on function public.rls_auto_enable() from %I', target_role);
    end if;
  end loop;

  -- Verify: no API-facing role may still execute the function.
  foreach target_role in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = target_role)
       and pg_catalog.has_function_privilege(target_role, fn, 'EXECUTE') then
      raise exception
        '0001_security_baseline: role % can still execute public.rls_auto_enable(). Check function ownership and membership.',
        target_role;
    end if;
  end loop;

  -- Report on ensure_rls without changing it.
  for trg in
    select e.evtname, e.evtenabled
      from pg_catalog.pg_event_trigger e
     where e.evtfoid = fn
  loop
    if trg.evtenabled = 'D' then
      raise warning '0001_security_baseline: event trigger % is disabled. Not changed by this migration.', trg.evtname;
    else
      raise notice '0001_security_baseline: event trigger % is still enabled (%).', trg.evtname, trg.evtenabled;
    end if;
  end loop;

  if not found then
    raise warning '0001_security_baseline: no event trigger uses public.rls_auto_enable(). New tables will not get RLS automatically.';
  end if;
end
$migration$;
