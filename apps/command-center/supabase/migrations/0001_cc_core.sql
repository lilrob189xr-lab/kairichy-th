-- ============================================================================
-- Command Center 0001_cc_core.sql
-- Target: a NEW, dedicated Supabase project for the Command Center. NEVER Project A (website).
-- Status: PREPARED, NOT APPLIED. Applying needs separate owner approval.
-- Rollback: supabase/rollback/0001_cc_core.down.sql
-- Design: browser (authenticated) = SELECT only for org owners. All writes come from the server
-- with the service role. Approvals and audit rows are immutable / append-only in the database.
-- ============================================================================
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------- helpers ----------
create or replace function private.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- tables ----------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Extra table (14th): who is an owner. Agents are never rows here.
create table public.org_owners (
  org_id uuid not null references public.organizations(id) on delete restrict,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table public.business_locations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  name text not null,
  address text,
  google_place_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  provider text not null check (provider in ('google_business','google_ads','meta_ads','search_console','other')),
  label text not null,
  status text not null default 'disconnected' check (status in ('disconnected','connected','error')),
  -- Phase 1 never stores tokens. Reserved for Phase 2: AES-256-GCM ciphertext only, never readable by browser roles.
  secret_ciphertext bytea,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  key text not null check (key in ('website_seo','google_business','meta_ads','google_ads')),
  name text not null,
  permission text not null default 'read_only' check (permission in ('read_only','propose')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, key)
);

create table public.ai_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  agent_key text not null,
  title text not null check (char_length(title) between 1 and 200),
  input text not null default '' check (char_length(input) <= 4000),
  status text not null default 'queued' check (status in ('queued','running','awaiting_approval','completed','failed','cancelled')),
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (org_id, agent_key) references public.agents(org_id, key) on delete restrict
);

create table public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  task_id uuid not null references public.ai_tasks(id) on delete restrict,
  prompt_id text not null,
  prompt_hash text not null,
  model text not null,
  status text not null check (status in ('ok','failed')),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  error text,
  output jsonb,
  created_at timestamptz not null default now()
);

create table public.ai_memory (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  agent_key text,
  kind text not null,
  content text not null check (char_length(content) <= 4000),
  trust text not null check (trust in ('owner','system','untrusted_external')),
  source text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  task_id uuid references public.ai_tasks(id) on delete restrict,
  agent_key text not null,
  action_type text not null,
  payload jsonb not null,
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  signature text not null check (signature ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','superseded','consumed')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  consumed_at timestamptz,
  superseded_by uuid references public.approval_requests(id) on delete restrict,
  foreign key (org_id, agent_key) references public.agents(org_id, key) on delete restrict,
  -- approved/consumed rows must name the human who decided
  constraint approval_decider_required check (status not in ('approved','consumed') or decided_by is not null),
  constraint approval_consumed_time check (status <> 'consumed' or consumed_at is not null),
  -- hard deny list mirrored in the database (defence in depth; the code list is authoritative)
  constraint approval_action_not_forbidden check (
    action_type !~* '^(ads\.budget|ads\.campaign|meta\.budget|meta\.campaign|google_ads\.budget|google_ads\.campaign|content\.publish|website\.|business_profile\.|review\.reply|db\.production\.)'
  )
);

create table public.approval_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  approval_id uuid not null references public.approval_requests(id) on delete restrict,
  type text not null,
  actor text not null,
  detail jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);

create table public.execution_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  approval_id uuid not null unique references public.approval_requests(id) on delete restrict,   -- one job per approval
  idempotency_key text not null unique,                                                         -- duplicate execution is impossible
  status text not null default 'pending' check (status in ('pending','running','succeeded','failed','blocked')),
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.execution_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  job_id uuid not null references public.execution_jobs(id) on delete restrict,
  level text not null check (level in ('info','warn','error')),
  message text not null,
  at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete restrict,
  seq bigint not null check (seq >= 1),
  actor text not null,
  action text not null,
  target text,
  detail jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  prev_hash text not null,
  row_hash text not null,
  unique (org_id, seq)
);

create table public.system_settings (
  org_id uuid not null references public.organizations(id) on delete restrict,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (org_id, key)
);

-- ---------- indexes (FKs and hot paths) ----------
create index on public.business_locations (org_id);
create index on public.connected_accounts (org_id);
create index on public.ai_tasks (org_id, status, created_at desc);
create index on public.ai_tasks (org_id, agent_key);
create index on public.ai_runs (task_id);
create index on public.ai_runs (org_id, created_at desc);
create index on public.ai_memory (org_id, agent_key);
create index on public.ai_memory (expires_at) where expires_at is not null;
create index on public.approval_requests (org_id, status, expires_at);
create index on public.approval_requests (task_id);
create index on public.approval_requests (superseded_by) where superseded_by is not null;
create index on public.approval_events (approval_id, at);
create index on public.execution_logs (job_id, at);
create index on public.audit_logs (org_id, at desc);

-- ---------- triggers ----------
create trigger trg_touch_org before update on public.organizations for each row execute function private.touch_updated_at();
create trigger trg_touch_loc before update on public.business_locations for each row execute function private.touch_updated_at();
create trigger trg_touch_acc before update on public.connected_accounts for each row execute function private.touch_updated_at();
create trigger trg_touch_agents before update on public.agents for each row execute function private.touch_updated_at();
create trigger trg_touch_tasks before update on public.ai_tasks for each row execute function private.touch_updated_at();
create trigger trg_touch_jobs before update on public.execution_jobs for each row execute function private.touch_updated_at();
create trigger trg_touch_settings before update on public.system_settings for each row execute function private.touch_updated_at();

-- Approval identity and payload are immutable; status only moves forward along allowed edges.
create or replace function private.guard_approval() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'approval_requests rows cannot be deleted'; end if;
  if new.id <> old.id or new.org_id <> old.org_id or new.agent_key <> old.agent_key or new.action_type <> old.action_type
     or new.payload is distinct from old.payload or new.payload_hash <> old.payload_hash or new.signature <> old.signature
     or new.expires_at <> old.expires_at or new.created_at <> old.created_at then
    raise exception 'approval payload and identity are immutable';
  end if;
  if old.status <> new.status and not (
       (old.status = 'pending'  and new.status in ('approved','rejected','expired','superseded')) or
       (old.status = 'approved' and new.status in ('consumed','expired','superseded'))) then
    raise exception 'illegal approval status change % -> %', old.status, new.status;
  end if;
  -- once decided, the decider cannot be rewritten
  if old.decided_by is not null and new.decided_by is distinct from old.decided_by then
    raise exception 'decided_by is immutable';
  end if;
  return new;
end $$;
create trigger trg_guard_approval before update or delete on public.approval_requests for each row execute function private.guard_approval();

-- Append-only tables.
create or replace function private.append_only() returns trigger language plpgsql as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger trg_audit_append_only before update or delete on public.audit_logs for each row execute function private.append_only();
create trigger trg_events_append_only before update or delete on public.approval_events for each row execute function private.append_only();
create trigger trg_execlogs_append_only before update or delete on public.execution_logs for each row execute function private.append_only();
create trigger trg_audit_no_truncate before truncate on public.audit_logs for each statement execute function private.append_only();

-- Audit hash chain linkage is enforced by the database; hashes are computed by the application and verified by it.
create or replace function private.audit_chain() returns trigger language plpgsql as $$
declare last_seq bigint; last_hash text;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.org_id::text, 1));
  select seq, row_hash into last_seq, last_hash from public.audit_logs where org_id = new.org_id order by seq desc limit 1;
  if last_seq is null then
    if new.seq <> 1 or new.prev_hash <> 'GENESIS' then raise exception 'audit chain must start at seq 1 with GENESIS'; end if;
  else
    if new.seq <> last_seq + 1 or new.prev_hash <> last_hash then raise exception 'audit chain broken (expected seq % )', last_seq + 1; end if;
  end if;
  return new;
end $$;
create trigger trg_audit_chain before insert on public.audit_logs for each row execute function private.audit_chain();

-- Ownership check used by RLS. SECURITY DEFINER so policies on org_owners cannot recurse.
create or replace function private.is_org_owner(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.org_owners o where o.org_id = p_org and o.user_id = auth.uid());
$$;
revoke all on function private.is_org_owner(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_org_owner(uuid) to authenticated;

-- ---------- grants: default deny ----------
revoke all on all tables in schema public from public, anon, authenticated, service_role;
revoke all on all functions in schema private from public, anon;
grant select on public.organizations, public.org_owners, public.business_locations, public.agents, public.ai_tasks, public.ai_runs,
  public.ai_memory, public.approval_requests, public.approval_events, public.execution_jobs, public.execution_logs,
  public.audit_logs, public.system_settings to authenticated;
-- connected_accounts: browser can never read secret_ciphertext
grant select (id, org_id, provider, label, status, created_at, updated_at) on public.connected_accounts to authenticated;
-- server (service_role): full DML, but audit/events/logs are insert+select only and nothing can TRUNCATE
grant select, insert, update on public.organizations, public.business_locations, public.connected_accounts, public.agents,
  public.ai_tasks, public.ai_runs, public.ai_memory, public.approval_requests, public.execution_jobs, public.system_settings to service_role;
grant select, insert, delete on public.org_owners to service_role;
grant select, insert on public.approval_events, public.execution_logs, public.audit_logs to service_role;

-- ---------- RLS: enabled AND forced on every table ----------
do $$ declare t text; begin
  foreach t in array array['organizations','org_owners','business_locations','connected_accounts','agents','ai_tasks','ai_runs','ai_memory',
                           'approval_requests','approval_events','execution_jobs','execution_logs','audit_logs','system_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- owners can read their own org's rows; nobody else can read anything; no write policy exists for browser roles
create policy org_select on public.organizations for select to authenticated using (private.is_org_owner(id));
create policy owners_self on public.org_owners for select to authenticated using (user_id = auth.uid());
do $$ declare t text; begin
  foreach t in array array['business_locations','connected_accounts','agents','ai_tasks','ai_runs','ai_memory','approval_requests',
                           'approval_events','execution_jobs','execution_logs','audit_logs','system_settings'] loop
    execute format('create policy %I on public.%I for select to authenticated using (private.is_org_owner(org_id))', t || '_owner_select', t);
  end loop;
end $$;
-- the service role bypasses RLS by design; forced RLS still applies to table owners, so give it explicit policies too
do $$ declare t text; begin
  foreach t in array array['organizations','org_owners','business_locations','connected_accounts','agents','ai_tasks','ai_runs','ai_memory',
                           'approval_requests','approval_events','execution_jobs','execution_logs','audit_logs','system_settings'] loop
    execute format('create policy %I on public.%I for all to service_role using (true) with check (true)', t || '_service_all', t);
  end loop;
end $$;

-- ---------- retention (functions only; enabling a schedule is a separate owner decision) ----------
-- audit_logs are NEVER purged by default (retention: keep >= 2 years, purge only by owner-approved manual job).
create or replace function private.purge_expired() returns jsonb language plpgsql security definer set search_path = '' as $$
declare m int; r int;
begin
  delete from public.ai_memory where expires_at is not null and expires_at < now(); get diagnostics m = row_count;
  delete from public.ai_runs where created_at < now() - interval '180 days'; get diagnostics r = row_count;
  return jsonb_build_object('memory', m, 'runs', r);
end $$;
revoke all on function private.purge_expired() from public, anon, authenticated;
grant execute on function private.purge_expired() to service_role;
grant usage on schema private to service_role;

insert into public.system_settings (org_id, key, value)
select id, 'global_stop', 'false'::jsonb from public.organizations on conflict do nothing;

commit;
