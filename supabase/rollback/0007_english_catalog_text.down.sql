-- ============================================================================
-- 0007_english_catalog_text.down.sql
-- Rollback for supabase/migrations/0007_english_catalog_text.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  NOT RUN. 0007 is applied on Project A; run this only with owner approval.
--
-- Drops the English text columns. English text entered in them is LOST (it
-- exists nowhere else), so export it first if any was entered. No other
-- column or row changes. Safe to run twice.
-- If the migration history was recorded for 0007, also remove that row:
--   delete from supabase_migrations.schema_migrations where version = '0007';
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
-- ============================================================================

begin;

alter table public.products
  drop constraint if exists products_description_en_not_blank,
  drop constraint if exists products_description_en_confirmed,
  drop constraint if exists products_attributes_en_is_array,
  drop constraint if exists products_attributes_en_confirmed,
  drop constraint if exists products_attributes_en_shape;
alter table public.product_images
  drop constraint if exists product_images_alt_en_not_blank;

alter table public.products
  drop column if exists description_en,
  drop column if exists attributes_en,
  drop column if exists confirmed_description_en,
  drop column if exists confirmed_attributes_en;
alter table public.product_images
  drop column if exists alt_en;

commit;
