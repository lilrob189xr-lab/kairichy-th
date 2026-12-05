-- ============================================================================
-- 0004_spec_normalize.down.sql
-- Rollback for supabase/migrations/0004_spec_normalize.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- Removes the spec-cleaning trigger and its functions. Changes no data: rows
-- saved while 0004 was in place keep their cleaned text. Safe to run twice.
-- Run it before the 0002 rollback (that one drops schema private RESTRICT).
-- If the migration history was recorded for 0004, also remove that row:
--   delete from supabase_migrations.schema_migrations where version = '0004';
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
-- ============================================================================

drop trigger if exists normalize_specs on public.products;
drop function if exists private.normalize_product_specs();
drop function if exists private.normalized_specs(text, text, text, text, jsonb);
drop function if exists private.spec_key(text);
drop function if exists private.spec_clean(text);
