#!/usr/bin/env bash
# Throwaway Postgres in Docker: applies the migration, runs the SQL tests, a parallel duplicate-execution test, and the rollback.
# Never connects to Supabase. Needs Docker only. PG_IMAGE overrides the image.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; ROOT="$HERE/.."
IMAGE="${PG_IMAGE:-postgres:17}"; NAME="cc-test-$$"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }; trap cleanup EXIT
docker run -d --name "$NAME" -e POSTGRES_PASSWORD=pw "$IMAGE" >/dev/null
for i in $(seq 1 60); do docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
sleep 2
psqlc() { docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 -U postgres "$@"; }
psqlc -c "create database cc" 
P() { psqlc -d cc "$@"; }
P <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;   -- imitate Supabase defaults
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
SQL
echo "== apply migration"; P < "$ROOT/migrations/0001_cc_core.sql"
echo "== SQL tests"; psqlc -d cc < "$HERE/0001_cc_core.test.sql" 2>&1 | grep -E "PASS|FAIL|ALL SQL|ERROR" | sed 's/^psql:[^ ]* //'
echo "== idempotency under concurrency (20 parallel executors, same key)"
P -c "insert into organizations (id,name) values ('33333333-3333-3333-3333-333333333333','C') on conflict do nothing; insert into agents (org_id,key,name) values ('33333333-3333-3333-3333-333333333333','meta_ads','M') on conflict do nothing; insert into approval_requests (id,org_id,agent_key,action_type,payload,payload_hash,signature,expires_at) values ('dddddddd-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','meta_ads','noop.dry_run','{}',repeat('a',64),repeat('b',64),now()+interval '1 day') on conflict do nothing;"
for i in $(seq 1 20); do
  (docker exec -i "$NAME" psql -X -q -U postgres -d cc -c "set role service_role; insert into execution_jobs (approval_id, org_id, idempotency_key) values ('dddddddd-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','par-key')" >/dev/null 2>&1 && echo won >> /tmp/cc-par-$$ || true) &
done; wait
WON=$(wc -l < /tmp/cc-par-$$ | tr -d ' '); rm -f /tmp/cc-par-$$
ROWS=$(docker exec -i "$NAME" psql -X -A -t -U postgres -d cc -c "select count(*) from execution_jobs where idempotency_key='par-key'")
[ "$WON" = "1" ] && [ "$ROWS" = "1" ] && echo "PASS  exactly 1 of 20 parallel claimers succeeded (rows=$ROWS)" || { echo "FAIL  parallel claim: won=$WON rows=$ROWS"; exit 1; }
echo "== rollback"; P < "$ROOT/rollback/0001_cc_core.down.sql"
LEFT=$(docker exec -i "$NAME" psql -X -A -t -U postgres -d cc -c "select count(*) from pg_tables where schemaname='public'")
[ "$LEFT" = "0" ] && echo "PASS  rollback removed all tables" || { echo "FAIL  tables left: $LEFT"; exit 1; }
echo "== re-apply after rollback"; P < "$ROOT/migrations/0001_cc_core.sql" && echo "PASS  migration re-applies cleanly"
echo "ALL DATABASE TESTS PASSED"
