-- ============================================================================
-- 0003_revoke_service_role_truncate.sql  (W-1b)
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval.
--
-- Why: 0002 grants ALL on the catalog tables to service_role, which includes
-- TRUNCATE (and audit_log kept TRUNCATE from the default privileges).
-- private.audit_row_change() is a row-level trigger for INSERT/UPDATE/DELETE
-- only, so a TRUNCATE by service_role would empty a table without any
-- audit_log entry. After this migration service_role can still SELECT,
-- INSERT, UPDATE and DELETE (row by row, audited) but cannot TRUNCATE.
--
-- Not changed: anon and authenticated (0002 already revoked TRUNCATE from
-- them), the table owner postgres, RLS, policies, functions and data.
-- REFERENCES, TRIGGER and MAINTAIN for service_role are left as they are.
--
-- Safe to run twice (REVOKE of a privilege that is not held is a no-op).
-- Rollback: supabase/rollback/0003_revoke_service_role_truncate.down.sql
-- ============================================================================

revoke truncate on
  public.categories,
  public.products,
  public.product_notes,
  public.product_images,
  public.product_slug_redirects,
  public.admin_users,
  public.audit_log
from service_role;
