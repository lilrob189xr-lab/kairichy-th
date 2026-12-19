-- RLS / constraint / immutability / idempotency tests for 0001_cc_core.sql. Run by 0001_cc_core.test.sh.
\set ON_ERROR_STOP on
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c then raise notice 'PASS  %', label; else raise exception 'FAIL  %', label; end if; end $$;
create or replace function pg_temp.fails(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'PASS  % (%)', label, left(sqlerrm, 70); return; end;
  raise exception 'FAIL  % (statement succeeded)', label;
end $$;
create or replace function pg_temp.jwt(u uuid) returns void language sql as $$ select set_config('request.jwt.claim.sub', u::text, false) $$;

-- fixtures as superuser
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000b2');
insert into public.organizations (id, name) values ('11111111-1111-1111-1111-111111111111','Org A'), ('22222222-2222-2222-2222-222222222222','Org B');
insert into public.org_owners values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-0000000000a1');
insert into public.org_owners values ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-0000000000b2');
insert into public.agents (org_id, key, name) values ('11111111-1111-1111-1111-111111111111','website_seo','SEO'), ('22222222-2222-2222-2222-222222222222','website_seo','SEO');
insert into public.ai_tasks (id, org_id, agent_key, title, created_by) values ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','website_seo','t','x'), ('bbbbbbbb-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','website_seo','t','x');
insert into public.connected_accounts (org_id, provider, label, secret_ciphertext) values ('11111111-1111-1111-1111-111111111111','other','acc','\xdeadbeef');

-- 1. RLS enabled + forced on every table
select pg_temp.ok((select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity) = 14, 'RLS enabled and forced on all 14 tables');

-- 2. anon sees nothing and can write nothing
set role anon;
select pg_temp.fails('select * from public.ai_tasks', 'anon cannot select ai_tasks');
select pg_temp.fails('select * from public.audit_logs', 'anon cannot select audit_logs');
select pg_temp.fails($$insert into public.system_settings values ('11111111-1111-1111-1111-111111111111','global_stop','false')$$, 'anon cannot insert settings');
reset role;

-- 3. owner A reads only org A; cannot see org B; cannot write
set role authenticated; select pg_temp.jwt('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from public.ai_tasks) = 1, 'owner A sees exactly its 1 task');
select pg_temp.ok((select count(*) from public.ai_tasks where org_id='22222222-2222-2222-2222-222222222222') = 0, 'owner A cannot see org B tasks');
select pg_temp.ok((select count(*) from public.organizations) = 1, 'owner A sees only its organization');
select pg_temp.ok((select count(*) from public.org_owners) = 1, 'owner A sees only its own owner row');
select pg_temp.fails($$insert into public.ai_tasks (org_id, agent_key, title, created_by) values ('11111111-1111-1111-1111-111111111111','website_seo','x','y')$$, 'authenticated owner cannot insert tasks directly');
select pg_temp.fails($$update public.agents set permission='propose'$$, 'authenticated owner cannot change agent permission');
select pg_temp.fails($$update public.system_settings set value='true'$$, 'authenticated owner cannot flip settings from the browser');
select pg_temp.fails('select secret_ciphertext from public.connected_accounts', 'browser role cannot read secret_ciphertext');
select pg_temp.ok((select count(*) from public.connected_accounts) = 1, 'browser role can read non-secret account columns');
reset role;

-- 4. authenticated user who is NOT an owner of anything sees nothing
insert into auth.users values ('00000000-0000-0000-0000-0000000000c3');
set role authenticated; select pg_temp.jwt('00000000-0000-0000-0000-0000000000c3');
select pg_temp.ok((select count(*) from public.ai_tasks) = 0, 'non-owner sees zero tasks');
select pg_temp.ok((select count(*) from public.approval_requests) = 0, 'non-owner sees zero approvals');
reset role;

-- 5. approvals: constraints, immutability, state machine
set role service_role;
select pg_temp.fails($$insert into public.approval_requests (org_id, agent_key, action_type, payload, payload_hash, signature, expires_at) values ('11111111-1111-1111-1111-111111111111','website_seo','ads.budget.increase','{}',repeat('a',64),repeat('b',64), now()+interval '1 day')$$, 'DB rejects forbidden action types');
select pg_temp.fails($$insert into public.approval_requests (org_id, agent_key, action_type, payload, payload_hash, signature, expires_at, status) values ('11111111-1111-1111-1111-111111111111','website_seo','noop.dry_run','{}',repeat('a',64),repeat('b',64), now()+interval '1 day','approved')$$, 'approved row must name decided_by');
select pg_temp.fails($$insert into public.approval_requests (org_id, agent_key, action_type, payload, payload_hash, signature, expires_at) values ('11111111-1111-1111-1111-111111111111','nope','noop.dry_run','{}',repeat('a',64),repeat('b',64), now()+interval '1 day')$$, 'FK: unknown agent rejected');
insert into public.approval_requests (id, org_id, agent_key, action_type, payload, payload_hash, signature, expires_at) values ('cccccccc-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','website_seo','noop.dry_run','{"a":1}',repeat('a',64),repeat('b',64), now()+interval '1 day');
select pg_temp.fails($$update public.approval_requests set payload='{"a":2}' where id='cccccccc-0000-0000-0000-000000000001'$$, 'payload is immutable');
select pg_temp.fails($$update public.approval_requests set payload_hash=repeat('c',64) where id='cccccccc-0000-0000-0000-000000000001'$$, 'payload_hash is immutable');
select pg_temp.fails($$update public.approval_requests set signature=repeat('c',64) where id='cccccccc-0000-0000-0000-000000000001'$$, 'signature is immutable');
select pg_temp.fails($$update public.approval_requests set expires_at=now()+interval '99 days' where id='cccccccc-0000-0000-0000-000000000001'$$, 'expiry cannot be extended');
select pg_temp.fails($$update public.approval_requests set status='consumed', consumed_at=now(), decided_by='00000000-0000-0000-0000-0000000000a1' where id='cccccccc-0000-0000-0000-000000000001'$$, 'cannot jump pending -> consumed');
update public.approval_requests set status='approved', decided_by='00000000-0000-0000-0000-0000000000a1', decided_at=now() where id='cccccccc-0000-0000-0000-000000000001';
select pg_temp.fails($$update public.approval_requests set decided_by='00000000-0000-0000-0000-0000000000b2' where id='cccccccc-0000-0000-0000-000000000001'$$, 'decided_by cannot be rewritten');
update public.approval_requests set status='consumed', consumed_at=now() where id='cccccccc-0000-0000-0000-000000000001';
select pg_temp.fails($$update public.approval_requests set status='approved' where id='cccccccc-0000-0000-0000-000000000001'$$, 'consumed cannot be re-approved');
select pg_temp.fails($$delete from public.approval_requests where id='cccccccc-0000-0000-0000-000000000001'$$, 'service_role has no DELETE on approvals');
reset role;
select pg_temp.fails($$delete from public.approval_requests$$, 'even the table owner cannot delete approvals (trigger)');

-- 6. idempotency: one job per approval, one per key
set role service_role;
insert into public.execution_jobs (approval_id, org_id, idempotency_key, status) values ('cccccccc-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','key-1','running');
select pg_temp.fails($$insert into public.execution_jobs (approval_id, org_id, idempotency_key) values ('cccccccc-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','key-2')$$, 'second job for same approval rejected');
select pg_temp.fails($$insert into public.execution_jobs (approval_id, org_id, idempotency_key) values (gen_random_uuid(),'11111111-1111-1111-1111-111111111111','key-3')$$, 'FK blocks job for unknown approval (violates foreign key)');
reset role;

-- 7. audit log: append-only, chain enforced
set role service_role;
insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('11111111-1111-1111-1111-111111111111',1,'a','x','GENESIS','h1');
insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('11111111-1111-1111-1111-111111111111',2,'a','y','h1','h2');
select pg_temp.fails($$insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('11111111-1111-1111-1111-111111111111',2,'a','dup','h2','h3')$$, 'duplicate seq rejected');
select pg_temp.fails($$insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('11111111-1111-1111-1111-111111111111',3,'a','fork','WRONG','h3')$$, 'wrong prev_hash rejected');
select pg_temp.fails($$insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('11111111-1111-1111-1111-111111111111',5,'a','gap','h2','h3')$$, 'sequence gap rejected');
select pg_temp.fails($$update public.audit_logs set actor='evil'$$, 'service_role cannot UPDATE audit_logs');
select pg_temp.fails($$delete from public.audit_logs$$, 'service_role cannot DELETE audit_logs');
select pg_temp.fails($$truncate public.audit_logs$$, 'service_role cannot TRUNCATE audit_logs');
reset role;
select pg_temp.fails($$update public.audit_logs set actor='evil'$$, 'even table owner: UPDATE audit_logs blocked by trigger');
select pg_temp.fails($$delete from public.audit_logs$$, 'even table owner: DELETE audit_logs blocked by trigger');
select pg_temp.fails($$truncate public.audit_logs$$, 'even table owner: TRUNCATE audit_logs blocked by trigger');

-- 8. owner A can read own audit but not org B's
insert into public.audit_logs (org_id, seq, actor, action, prev_hash, row_hash) values ('22222222-2222-2222-2222-222222222222',1,'b','x','GENESIS','hb1');
set role authenticated; select pg_temp.jwt('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from public.audit_logs) = 2, 'owner A reads only its own 2 audit rows');
select pg_temp.fails($$select private.purge_expired()$$, 'browser role cannot call purge function');
reset role;

-- 9. no public/anon/authenticated privilege on private schema functions beyond is_org_owner
select pg_temp.ok(not has_function_privilege('anon','private.is_org_owner(uuid)','execute'), 'anon cannot execute is_org_owner');
select pg_temp.ok(not has_function_privilege('authenticated','private.purge_expired()','execute'), 'authenticated cannot execute purge_expired');
select pg_temp.ok(has_function_privilege('service_role','private.purge_expired()','execute'), 'service_role can execute purge_expired');
select pg_temp.ok((select count(*) from information_schema.role_table_grants where grantee in ('anon','public') and table_schema='public') = 0, 'anon/public hold zero table grants');
select pg_temp.ok(not exists (select 1 from information_schema.role_table_grants where grantee='service_role' and privilege_type in ('TRUNCATE') and table_schema='public'), 'service_role has no TRUNCATE anywhere');
select pg_temp.ok(not exists (select 1 from information_schema.role_table_grants where grantee='authenticated' and privilege_type <> 'SELECT' and table_schema='public'), 'authenticated holds SELECT only');
select pg_temp.ok((select count(*) from pg_tables where schemaname='public') = 14, '14 tables created (13 specified + org_owners)');
\echo ALL SQL TESTS PASSED
