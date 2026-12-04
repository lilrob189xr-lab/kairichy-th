-- ============================================================================
-- 0005_slug_concurrency_lock.sql  (W3)
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval, as ONE
--          transaction. Tested only against a local Postgres 17 container
--          (supabase/tests/0002_catalog_schema.test.sh, section 7e).
--
-- Why: guard_product_slug and guard_redirect_slug (0002) check the OTHER
-- table (products <-> product_slug_redirects) without a lock. Under READ
-- COMMITTED a transaction cannot see the other one's uncommitted row, and
-- UNIQUE / PRIMARY KEY only work inside one table, so two admins working at
-- the same time could commit a live slug that is also a redirect to another
-- product (reproduced in Docker: rename + reuse of the freed slug, new
-- redirect + same slug, new product + same redirect).
--
-- Fix: before checking, both guards take a transaction-level advisory lock on
-- every slug they touch (the new one and, on UPDATE, the old one). A second
-- transaction on the same slug waits until the first one ends; its check
-- then runs with a fresh snapshot (plpgsql takes one per statement in READ
-- COMMITTED) and sees the committed row. Locks are taken in a fixed order
-- (by hash), so the slugs of one statement can never deadlock each other.
-- Locks are released automatically at commit or rollback.
--
--   private.lock_slugs(text[])    locks each distinct non-null slug, in the
--                                 namespace hashtext('kairichy.slug'). Not
--                                 SECURITY DEFINER: only the two SECURITY
--                                 DEFINER guards (owner postgres) call it.
--                                 EXECUTE is revoked from PUBLIC.
--   private.guard_product_slug()  0002 body + the lock as first statement
--   private.guard_redirect_slug() 0002 body + the lock as first statement
--
-- Not changed: tables, data, constraints, triggers (same names, timing and
-- columns), record_old_slug, RLS, policies, grants, auth, 0003 (W-1b) and
-- 0004 (W2). Two different slugs with the same hash only wait for each other;
-- they never get a wrong result.
--
-- Not safe to run twice (create function lock_slugs); roll back first.
-- Rollback: supabase/rollback/0005_slug_concurrency_lock.down.sql
-- (order: 0005, then 0004, then 0002).
-- ============================================================================

create function private.lock_slugs(slugs text[])
returns void
language plpgsql
volatile
set search_path = ''
as $fn$
declare
  k integer;
begin
  for k in
    select distinct pg_catalog.hashtext(s)
      from pg_catalog.unnest(slugs) s
     where s is not null
     order by 1
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('kairichy.slug'), k);
  end loop;
end
$fn$;

revoke all on function private.lock_slugs(text[]) from public;

create or replace function private.guard_product_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  owner_id text;
begin
  perform private.lock_slugs(array[new.slug, case when tg_op = 'UPDATE' then old.slug end]);
  select r.product_id into owner_id
    from public.product_slug_redirects r
   where r.old_slug = new.slug;
  if owner_id is not null and owner_id <> new.id then
    raise exception 'slug "%" is an old URL of product % and cannot be reused', new.slug, owner_id
      using errcode = 'unique_violation';
  end if;
  return new;
end
$fn$;

create or replace function private.guard_redirect_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  perform private.lock_slugs(array[new.old_slug, case when tg_op = 'UPDATE' then old.old_slug end]);
  if exists (select 1 from public.products p where p.slug = new.old_slug) then
    raise exception 'old_slug "%" is the live slug of a product; a live URL cannot be a redirect', new.old_slug
      using errcode = 'unique_violation';
  end if;
  return new;
end
$fn$;

-- Guard: the current data must already be consistent (no live slug is also a
-- redirect). Read-only; aborts the whole migration otherwise.
do $guard$
begin
  if exists (select 1 from public.products p
               join public.product_slug_redirects r on r.old_slug = p.slug) then
    raise exception '0005 aborted: a live product slug is also a redirect; fix the data first';
  end if;
end
$guard$;
