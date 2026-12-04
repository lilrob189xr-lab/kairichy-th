-- ============================================================================
-- Test fixture: a minimal stand-in for a fresh Supabase Project A database.
-- Used ONLY by supabase/tests/0001_security_baseline.test.sh and
-- 0002_catalog_schema.test.sh against a throwaway local Postgres 17
-- container. Never run this against Supabase.
--
-- Run as a superuser (the test container's supabase_admin).
--
-- What it reproduces, from the read-only audit of Project A:
--   * role postgres is NOT a superuser and owns public.rls_auto_enable()
--   * roles anon, authenticated, service_role, with Supabase-style default
--     privileges that grant EXECUTE on new public functions to all three
--     and TRUNCATE/REFERENCES/TRIGGER/MAINTAIN on new public tables
--   * public.rls_auto_enable(): SECURITY DEFINER, search_path = pg_catalog,
--     returns event_trigger, enables RLS on new tables in schema public
--   * event trigger ensure_rls on CREATE TABLE, CREATE TABLE AS, SELECT INTO
--
-- The function BODY below is a reconstruction from that audit. The real body
-- was not read again in Phase 1, because running SQL on Supabase was not
-- allowed. The properties that matter for 0001 (return type, SECURITY DEFINER,
-- owner, grants, trigger wiring) match what the audit and advisors reported.
-- ============================================================================

\set ON_ERROR_STOP on

create role postgres login password 'postgres' createrole createdb nosuperuser;
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

grant usage on schema public to anon, authenticated, service_role;
grant usage, create on schema public to postgres;
-- On Supabase, postgres can create schemas (Phase 2 creates schema private).
grant create on database postgres to postgres;
grant anon, authenticated, service_role to postgres;

alter default privileges for role postgres in schema public
  grant all on functions to anon, authenticated, service_role;
-- Tables: Project A's default privileges for role postgres in schema public
-- give the API roles only TRUNCATE, REFERENCES, TRIGGER and MAINTAIN
-- (pg_default_acl: anon=Dxtm, authenticated=Dxtm, service_role=Dxtm,
-- read-only check on 2026-12-04). SELECT/INSERT/UPDATE/DELETE come only from
-- explicit grants in the migrations.
alter default privileges for role postgres in schema public
  grant truncate, references, trigger, maintain on tables to anon, authenticated, service_role;

set role postgres;

create function public.rls_auto_enable()
returns event_trigger
language plpgsql
security definer
set search_path = pg_catalog
as $fn$
declare
  cmd record;
begin
  for cmd in
    select *
      from pg_catalog.pg_event_trigger_ddl_commands()
     where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
       and object_type in ('table', 'partitioned table')
       and schema_name = 'public'
  loop
    execute format('alter table %s enable row level security', cmd.object_identity);
  end loop;
end
$fn$;

reset role;

create event trigger ensure_rls
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function public.rls_auto_enable();
