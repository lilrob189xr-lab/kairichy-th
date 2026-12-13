-- ============================================================================
-- 0006_luxury_priority.down.sql
-- Rollback for supabase/migrations/0006_luxury_priority.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- Drops the two priority columns. The values in them are lost (they are not
-- used by anything else); no other column or row changes. The website and the
-- Admin editor fall back automatically when the columns are missing (tier 1
-- then comes from the built-in id list in src/lib/catalog-priority.ts).
-- Safe to run twice.
-- If the migration history was recorded for 0006, also remove that row:
--   delete from supabase_migrations.schema_migrations where version = '0006';
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
-- ============================================================================

begin;

alter table public.products drop constraint if exists products_featured_rank_check;
alter table public.products drop column if exists featured_rank;
alter table public.products drop column if exists luxury_brand;

commit;
