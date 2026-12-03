-- ============================================================================
-- Test fixture: a minimal stand-in for Supabase's auth schema.
-- Used ONLY by supabase/tests/0002_catalog_schema.test.sh against a throwaway
-- local Postgres 17 container. Never run this against Supabase.
--
-- Run as a superuser after supabase_baseline.sql.
--
-- auth.uid() and auth.jwt() read the request.jwt.claims setting, the way
-- Supabase's own functions do when PostgREST serves a request. Tests simulate
-- a request with:
--   set role authenticated;
--   select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated","aal":"aal2"}', true);
-- ============================================================================

\set ON_ERROR_STOP on

create schema auth;
grant usage on schema auth to postgres, anon, authenticated, service_role;

create table auth.users (
  id    uuid primary key,
  email text
);
grant references, select on auth.users to postgres;

create function auth.jwt()
returns jsonb
language sql
stable
as $fn$
  select coalesce(
    nullif(current_setting('request.jwt.claim', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')
  )::jsonb;
$fn$;

create function auth.uid()
returns uuid
language sql
stable
as $fn$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid;
$fn$;

grant execute on function auth.jwt(), auth.uid()
  to postgres, anon, authenticated, service_role;
