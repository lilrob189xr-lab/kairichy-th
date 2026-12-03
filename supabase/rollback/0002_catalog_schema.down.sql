-- ============================================================================
-- 0002_catalog_schema.down.sql
-- Rollback for supabase/migrations/0002_catalog_schema.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- WARNING: this DROPS the catalog tables and EVERY ROW in them, including the
-- audit log. Export the data first if it must be kept:
--   psql -qAt -f supabase/scripts/export-catalog.sql > catalog-backup.json
--   (and a pg_dump of public.audit_log)
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
--
-- Safe to run twice (IF EXISTS everywhere). Run with psql --single-transaction
-- so that a failure leaves nothing half-dropped. It touches nothing created by
-- 0001 or by Supabase itself.
-- ============================================================================

drop table if exists public.audit_log;
drop table if exists public.product_slug_redirects;
drop table if exists public.product_images;
drop table if exists public.product_notes;
drop table if exists public.products;
drop table if exists public.categories;
drop table if exists public.admin_users;

drop function if exists private.guard_redirect_slug();
drop function if exists private.record_old_slug();
drop function if exists private.guard_product_slug();
drop function if exists private.audit_row_change();
drop function if exists private.audit_log_is_append_only();
drop function if exists private.set_updated_at();
drop function if exists private.is_admin();

-- Only drop the schema if 0002 was the only thing using it.
drop schema if exists private restrict;
