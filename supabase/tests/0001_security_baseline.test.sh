#!/usr/bin/env bash
# =============================================================================
# Local test for supabase/migrations/0001_security_baseline.sql and its
# rollback. It starts a throwaway Postgres 17 container, loads a fixture that
# imitates a fresh Supabase Project A, and checks grants, RLS auto-enable,
# idempotency and rollback.
#
# It never connects to Supabase. It needs Docker and nothing else.
#
#   bash supabase/tests/0001_security_baseline.test.sh
#
# PG_IMAGE overrides the image (default postgres:17).
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UP="$ROOT/supabase/migrations/0001_security_baseline.sql"
DOWN="$ROOT/supabase/rollback/0001_security_baseline.down.sql"
FIXTURE="$ROOT/supabase/tests/fixtures/supabase_baseline.sql"
IMAGE="${PG_IMAGE:-postgres:17}"
NAME="kr-phase1-test-$$"

pass=0
fail=0

ok()  { pass=$((pass + 1)); printf '  PASS  %s\n' "$1"; }
bad() { fail=$((fail + 1)); printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"; }

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

# Run a file as a role in one transaction, the way a migration runner does.
run_file() { # role db file
  docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 --single-transaction \
    -U "$1" -d "$2" < "$3" 2>&1
}

# Return one value from a query run as supabase_admin.
q() { # db sql
  docker exec -i "$NAME" psql -X -A -t -v ON_ERROR_STOP=1 -U supabase_admin -d "$1" -c "$2"
}

# Run SQL as a role and return its combined output, never failing the script.
try_sql() { # role db sql
  docker exec -i "$NAME" psql -X -A -t -v ON_ERROR_STOP=1 -U "$1" -d "$2" -c "$3" 2>&1 || true
}

# Run a file and record PASS/FAIL; leaves its output in $out.
run_ok() { # label role db file
  local label="$1"; shift
  if out="$(run_file "$@")"; then ok "$label"; else bad "$label" "$out"; fi
}

expect_eq() { # label expected actual
  if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected '$2', got '$3'"; fi
}

expect_match() { # label pattern text
  if printf '%s' "$3" | grep -q -- "$2"; then ok "$1"; else bad "$1" "output did not contain '$2': $3"; fi
}

privs() { # db -> "anon,authenticated,public,service_role,postgres" as t/f
  q "$1" "select concat_ws(',',
      has_function_privilege('anon',          'public.rls_auto_enable()', 'EXECUTE'),
      has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE'),
      has_function_privilege('public',        'public.rls_auto_enable()', 'EXECUTE'),
      has_function_privilege('service_role',  'public.rls_auto_enable()', 'EXECUTE'),
      has_function_privilege('postgres',      'public.rls_auto_enable()', 'EXECUTE'))"
}

object_count() { # db -> count of tables, functions, policies, buckets-like objects
  q "$1" "select (select count(*) from pg_class where relnamespace = 'public'::regnamespace)
               + (select count(*) from pg_proc  where pronamespace = 'public'::regnamespace)
               + (select count(*) from pg_policy)
               + (select count(*) from pg_event_trigger)"
}

echo "Starting $IMAGE ..."
docker run -d --rm --name "$NAME" \
  -e POSTGRES_USER=supabase_admin -e POSTGRES_PASSWORD=test -e POSTGRES_DB=postgres \
  "$IMAGE" >/dev/null

for _ in $(seq 1 60); do
  if docker exec "$NAME" pg_isready -U supabase_admin -d postgres >/dev/null 2>&1 \
     && docker exec "$NAME" psql -X -U supabase_admin -d postgres -c 'select 1' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
echo "Server: $(q postgres 'show server_version')"

DB=postgres
run_file supabase_admin "$DB" "$FIXTURE" >/dev/null

echo
echo "1. Starting state (matches advisor lints 0028/0029)"
expect_eq "anon, authenticated, PUBLIC, service_role, postgres can EXECUTE" \
  "t,t,t,t,t" "$(privs $DB)"
out="$(try_sql postgres "$DB" "set role anon; select public.rls_auto_enable();")"
expect_match "a direct call by anon is refused by Postgres even before the fix" \
  "trigger functions can only be called as triggers" "$out"
expect_eq "event trigger ensure_rls is enabled" "O" \
  "$(q $DB "select evtenabled from pg_event_trigger where evtname = 'ensure_rls'")"

acl_before="$(q $DB "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
objects_before="$(object_count $DB)"

echo
echo "2. Apply 0001 as role postgres (as on hosted Supabase)"
run_ok "migration ran without error" postgres "$DB" "$UP"
expect_match "migration reports ensure_rls still enabled" "event trigger ensure_rls is still enabled" "$out"
expect_eq "only service_role and postgres keep EXECUTE" "f,f,f,t,t" "$(privs $DB)"
out="$(try_sql postgres "$DB" "set role anon; select public.rls_auto_enable();")"
expect_match "anon call is now denied" "permission denied for function rls_auto_enable" "$out"
out="$(try_sql postgres "$DB" "set role authenticated; select public.rls_auto_enable();")"
expect_match "authenticated call is now denied" "permission denied for function rls_auto_enable" "$out"
expect_eq "function is unchanged (still SECURITY DEFINER, owner postgres)" "t|postgres" \
  "$(q $DB "select (case when prosecdef then 't' else 'f' end) || '|' || pg_get_userbyid(proowner) from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
expect_eq "migration created or dropped no objects" "$objects_before" "$(object_count $DB)"

echo
echo "3. RLS auto-enable still works after the revoke"
try_sql postgres "$DB" "create table public.p1_create (id int);" >/dev/null
try_sql postgres "$DB" "create table public.p1_ctas as select 1 as x;" >/dev/null
try_sql postgres "$DB" "select 1 as x into public.p1_select_into;" >/dev/null
expect_eq "CREATE TABLE, CREATE TABLE AS, SELECT INTO all get RLS" "t,t,t" \
  "$(q $DB "select string_agg(relrowsecurity::text, ',' order by relname)
              from pg_class where relname in ('p1_create', 'p1_ctas', 'p1_select_into')" | sed 's/true/t/g; s/false/f/g')"
expect_eq "ensure_rls is still enabled" "O" \
  "$(q $DB "select evtenabled from pg_event_trigger where evtname = 'ensure_rls'")"
q $DB "drop table public.p1_create, public.p1_ctas, public.p1_select_into" >/dev/null
# A role WITHOUT execute on the function still gets RLS on its new table:
# event triggers do not check the creating role's EXECUTE privilege.
# (postgres is made a member so the SECURITY DEFINER body may alter the table.)
q $DB "create role p1_no_exec login; grant p1_no_exec to postgres;
       grant usage, create on schema public to p1_no_exec" >/dev/null
expect_eq "test role has no EXECUTE on the function" "f" \
  "$(q $DB "select has_function_privilege('p1_no_exec', 'public.rls_auto_enable()', 'EXECUTE')")"
try_sql p1_no_exec "$DB" "create table public.p1_no_exec_t (id int);" >/dev/null
expect_eq "its new table still gets RLS" "t" \
  "$(q $DB "select relrowsecurity from pg_class where relname = 'p1_no_exec_t'")"
q $DB "drop table public.p1_no_exec_t; revoke all on schema public from p1_no_exec; drop role p1_no_exec" >/dev/null

echo
echo "4. Running 0001 a second time is safe"
acl_after_up="$(q $DB "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
run_ok "second run ran without error" postgres "$DB" "$UP"
expect_eq "ACL identical after second run" "$acl_after_up" \
  "$(q $DB "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"

echo
echo "5. Rollback restores the earlier access"
run_ok "rollback ran without error" postgres "$DB" "$DOWN"
expect_eq "anon, authenticated, PUBLIC, service_role, postgres can EXECUTE again" "t,t,t,t,t" "$(privs $DB)"
try_sql postgres "$DB" "create table public.p1_after_down (id int);" >/dev/null
expect_eq "RLS auto-enable works after rollback" "t" \
  "$(q $DB "select relrowsecurity from pg_class where relname = 'p1_after_down'")"
q $DB "drop table public.p1_after_down" >/dev/null
acl_after_down="$(q $DB "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
run_ok "second rollback ran without error" postgres "$DB" "$DOWN"
expect_eq "ACL identical after second rollback" "$acl_after_down" \
  "$(q $DB "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
echo "        ACL before 0001:     $acl_before"
echo "        ACL after rollback:  $acl_after_down"

echo
echo "6. Up again after rollback"
run_ok "re-apply ran without error" postgres "$DB" "$UP"
expect_eq "access removed again" "f,f,f,t,t" "$(privs $DB)"

echo
echo "7. Database without rls_auto_enable() (e.g. a local stack without auto-RLS)"
q postgres "create database t_nofn" >/dev/null
run_ok "migration ran without error" postgres t_nofn "$UP"
expect_match "migration says there is nothing to revoke" "not found, nothing to revoke" "$out"
run_ok "rollback ran without error" postgres t_nofn "$DOWN"
expect_match "rollback says there is nothing to restore" "not found, nothing to restore" "$out"

echo
echo "8. Guard: a function with that name that is not an event trigger"
q postgres "create database t_guard" >/dev/null
q t_guard "grant usage, create on schema public to postgres" >/dev/null
try_sql postgres t_guard "create function public.rls_auto_enable() returns void language sql as 'select';
                          grant execute on function public.rls_auto_enable() to anon;" >/dev/null
if out="$(run_file postgres t_guard "$UP")"; then
  bad "migration stops with an error" "it succeeded: $out"
else
  ok "migration stops with an error"
fi
expect_match "error names the unexpected return type" "returns void, expected event_trigger" "$out"
expect_eq "nothing was changed (anon still has EXECUTE)" "t" \
  "$(q t_guard "select has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')")"

echo
echo "9. Starting ACL is NULL (Postgres default: EXECUTE only through PUBLIC)"
# The audit described Project A's ACL as the default. If proacl is NULL, every
# role's EXECUTE comes from PUBLIC alone, including service_role's.
q postgres "create database t_nullacl" >/dev/null
q t_nullacl "grant usage, create on schema public to postgres" >/dev/null
# shellcheck disable=SC2016  # $fn$ is a literal SQL dollar-quote tag
sed -n '/^create function public.rls_auto_enable()/,/^\$fn\$;/p' "$FIXTURE" \
  | docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 -U postgres -d t_nullacl >/dev/null
q t_nullacl "create event trigger ensure_rls on ddl_command_end
             when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
             execute function public.rls_auto_enable()" >/dev/null
expect_eq "starting proacl is NULL" "" \
  "$(q t_nullacl "select proacl from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"
expect_eq "before: all roles can EXECUTE (through PUBLIC)" "t,t,t,t,t" "$(privs t_nullacl)"
run_ok "migration ran without error" postgres t_nullacl "$UP"
expect_eq "after up: service_role also loses EXECUTE (only owner keeps it)" "f,f,f,f,t" "$(privs t_nullacl)"
try_sql postgres t_nullacl "create table public.p1_nullacl (id int);" >/dev/null
expect_eq "RLS auto-enable still works" "t" \
  "$(q t_nullacl "select relrowsecurity from pg_class where relname = 'p1_nullacl'")"
run_ok "rollback ran without error" postgres t_nullacl "$DOWN"
expect_eq "after rollback: effective EXECUTE matches the start" "t,t,t,t,t" "$(privs t_nullacl)"
echo "        ACL after rollback:  $(q t_nullacl "select proacl::text from pg_proc where oid = 'public.rls_auto_enable()'::regprocedure")"

echo
echo "Result: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
