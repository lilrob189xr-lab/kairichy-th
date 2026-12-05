-- ============================================================================
-- 0003_revoke_service_role_truncate.down.sql
-- Rollback for supabase/migrations/0003_revoke_service_role_truncate.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- Gives TRUNCATE back to service_role on the 7 catalog tables, i.e. the state
-- after 0002. It changes no data. Safe to run twice.
-- If the migration history was recorded for 0003, also remove that row:
--   delete from supabase_migrations.schema_migrations where version = '0003';
--
-- Lives in supabase/rollback/, not supabase/migrations/, so the Supabase CLI
-- never applies it as a forward migration.
-- ============================================================================

grant truncate on
  public.categories,
  public.products,
  public.product_notes,
  public.product_images,
  public.product_slug_redirects,
  public.admin_users,
  public.audit_log
to service_role;
