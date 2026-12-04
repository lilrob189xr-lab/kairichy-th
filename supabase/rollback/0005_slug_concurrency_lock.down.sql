-- ============================================================================
-- 0005_slug_concurrency_lock.down.sql
-- Rollback for supabase/migrations/0005_slug_concurrency_lock.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- Puts back the 0002 bodies of guard_product_slug and guard_redirect_slug
-- (copied byte for byte, so their source fingerprint matches 0002 again) and
-- drops private.lock_slugs. Changes no data. Safe to run twice.
-- Run it before the 0004 and 0002 rollbacks.
-- If the migration history was recorded for 0005, also remove that row:
--   delete from supabase_migrations.schema_migrations where version = '0005';
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
-- ============================================================================

create or replace function private.guard_product_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  owner_id text;
begin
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
  if exists (select 1 from public.products p where p.slug = new.old_slug) then
    raise exception 'old_slug "%" is the live slug of a product; a live URL cannot be a redirect', new.old_slug
      using errcode = 'unique_violation';
  end if;
  return new;
end
$fn$;

drop function if exists private.lock_slugs(text[]);
