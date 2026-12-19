-- Rollback for 0001_cc_core.sql. DESTRUCTIVE: drops all Command Center tables. Needs owner approval before running.
begin;
drop table if exists public.system_settings, public.audit_logs, public.execution_logs, public.execution_jobs, public.approval_events,
  public.approval_requests, public.ai_memory, public.ai_runs, public.ai_tasks, public.agents, public.connected_accounts,
  public.business_locations, public.org_owners, public.organizations cascade;
drop schema if exists private cascade;
commit;
