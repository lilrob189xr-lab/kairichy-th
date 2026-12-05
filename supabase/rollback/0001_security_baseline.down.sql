-- ============================================================================
-- 0001_security_baseline.down.sql
-- Rollback for supabase/migrations/0001_security_baseline.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- This file lives in supabase/rollback/, not supabase/migrations/, on purpose:
-- the Supabase CLI treats every <number>_<name>.sql file in migrations/ as a
-- forward migration, so a .down.sql there would be applied as one.
--
-- What it does
--   Grants EXECUTE on public.rls_auto_enable() back to PUBLIC, anon and
--   authenticated, which is the access the function had before 0001.
--   The stored ACL text can differ from the original (an explicit PUBLIC
--   entry instead of the default NULL ACL); effective privileges match.
--
-- Note: this re-opens Supabase advisor lints 0028 and 0029.
--
-- Safety
--   * Idempotent: GRANT of a privilege that is already held is a no-op.
--   * If the function does not exist it logs a NOTICE and changes nothing.
--   * It never touches the event trigger ensure_rls or any table.
-- ============================================================================

do $rollback$
declare
  fn          regprocedure := to_regprocedure('public.rls_auto_enable()');
  target_role text;
begin
  if fn is null then
    raise notice '0001_security_baseline.down: public.rls_auto_enable() not found, nothing to restore.';
    return;
  end if;

  execute 'grant execute on function public.rls_auto_enable() to public';

  foreach target_role in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = target_role) then
      execute format('grant execute on function public.rls_auto_enable() to %I', target_role);
    end if;
  end loop;

  raise notice '0001_security_baseline.down: EXECUTE restored to PUBLIC, anon, authenticated.';
end
$rollback$;
