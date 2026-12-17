#!/usr/bin/env bash
# =============================================================================
# Local test for Phase 2: supabase/migrations/0002_catalog_schema.sql, its
# rollback, the generated catalog seed and the comparison script.
#
# It starts a throwaway Postgres 17 container, loads fixtures that imitate
# Supabase Project A (roles, default privileges, auto-RLS event trigger and a
# small auth schema), applies 0001 + 0002 as role postgres, imports the seed,
# and checks the data, RLS, grants, audit log, constraints and rollback.
# Section 7c applies 0003 (W-1b, no TRUNCATE for service_role) and its rollback.
# Section 7h applies 0007 (English catalog text columns), its constraints and rollback.
# Section 7f checks the website's database reader (B1) as the anon role.
#
# It never connects to Supabase. It needs Docker, Node and `pnpm install`.
#
#   bash supabase/tests/0002_catalog_schema.test.sh
#
# PG_IMAGE overrides the image (default postgres:17).
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
M1="$ROOT/supabase/migrations/0001_security_baseline.sql"
UP="$ROOT/supabase/migrations/0002_catalog_schema.sql"
DOWN="$ROOT/supabase/rollback/0002_catalog_schema.down.sql"
M3="$ROOT/supabase/migrations/0003_revoke_service_role_truncate.sql"
M3_DOWN="$ROOT/supabase/rollback/0003_revoke_service_role_truncate.down.sql"
M4="$ROOT/supabase/migrations/0004_spec_normalize.sql"
M4_DOWN="$ROOT/supabase/rollback/0004_spec_normalize.down.sql"
M5="$ROOT/supabase/migrations/0005_slug_concurrency_lock.sql"
M5_DOWN="$ROOT/supabase/rollback/0005_slug_concurrency_lock.down.sql"
M7="$ROOT/supabase/migrations/0007_english_catalog_text.sql"
M7_DOWN="$ROOT/supabase/rollback/0007_english_catalog_text.down.sql"
SEED="$ROOT/supabase/seed/catalog_seed.sql"
EXPORT="$ROOT/supabase/scripts/export-catalog.sql"
COMPARE="$ROOT/supabase/scripts/compare-catalog.mjs"
SITE_CHECK="$ROOT/supabase/scripts/check-site-catalog.mjs"
SPEC_CHECK="$ROOT/supabase/scripts/check-spec-rules.mjs"
FIX_BASE="$ROOT/supabase/tests/fixtures/supabase_baseline.sql"
FIX_AUTH="$ROOT/supabase/tests/fixtures/supabase_auth.sql"
IMAGE="${PG_IMAGE:-postgres:17}"
NAME="kr-phase2-test-$$"
WORK="$(mktemp -d)"
DB=postgres

ADMIN_ID=11111111-1111-1111-1111-111111111111
USER_ID=22222222-2222-2222-2222-222222222222

pass=0
fail=0

ok()  { pass=$((pass + 1)); printf '  PASS  %s\n' "$1"; }
bad() { fail=$((fail + 1)); printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"; }

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf -- "$WORK"; }
trap cleanup EXIT

# Run a file as a role in one transaction, the way a migration runner does.
run_file() { # role file
  docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 --single-transaction \
    -U "$1" -d "$DB" < "$2" 2>&1
}
# Run a script file that manages its own transaction (the seed).
run_script() { # role file
  docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 -U "$1" -d "$DB" < "$2" 2>&1
}
run_ok() { # label role file
  local label="$1"; shift
  if out="$(run_file "$@")"; then ok "$label"; else bad "$label" "$out"; fi
}

# One value from a query run as supabase_admin (superuser).
q() { docker exec -i "$NAME" psql -X -A -t -v ON_ERROR_STOP=1 -U supabase_admin -d "$DB" -c "$1"; }

# Run SQL as an API role inside one transaction, with optional JWT claims,
# the way PostgREST does. Returns the output (errors included), never fails.
as_role() { # role claims-json sql
  docker exec -i "$NAME" psql -X -A -t -q -v ON_ERROR_STOP=1 -U postgres -d "$DB" 2>&1 <<SQL || true
begin;
select set_config('request.jwt.claims', '$2', true) \g /dev/null
set local role $1;
$3
commit;
SQL
}
ANON='{"role":"anon"}'
USER_AAL2="{\"sub\":\"$USER_ID\",\"role\":\"authenticated\",\"aal\":\"aal2\"}"
ADMIN_AAL1="{\"sub\":\"$ADMIN_ID\",\"role\":\"authenticated\",\"aal\":\"aal1\"}"
ADMIN_AAL2="{\"sub\":\"$ADMIN_ID\",\"role\":\"authenticated\",\"aal\":\"aal2\"}"

expect_eq() { # label expected actual
  if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected '$2', got '$3'"; fi
}
expect_match() { # label pattern text
  if printf '%s' "$3" | grep -q -- "$2"; then ok "$1"; else bad "$1" "output did not contain '$2': $3"; fi
}

compare_db() { # -> runs export + compare, leaves output in $out, returns its status
  docker exec -i "$NAME" psql -X -qAt -v ON_ERROR_STOP=1 -U postgres -d "$DB" < "$EXPORT" > "$WORK/db.json"
  out="$(node "$COMPARE" "$WORK/db.json" 2>&1)"
}

echo "Generated seed is current with src/data"
if out="$(node "$ROOT/supabase/scripts/build-catalog-seed.mjs" --check 2>&1)"; then ok "catalog_seed.sql matches a fresh build from src/data"; else bad "seed is stale" "$out"; fi

echo "Starting $IMAGE ..."
docker run -d --rm --name "$NAME" \
  -e POSTGRES_USER=supabase_admin -e POSTGRES_PASSWORD=test -e POSTGRES_DB=postgres \
  "$IMAGE" >/dev/null
# The image restarts the server once after init; wait for the final start.
for _ in $(seq 1 90); do
  if docker logs "$NAME" 2>&1 | grep -q 'PostgreSQL init process complete' \
     && docker exec "$NAME" psql -X -U supabase_admin -d postgres -c 'select 1' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
echo "Server: $(q 'show server_version')"

run_file supabase_admin "$FIX_BASE" >/dev/null
run_file supabase_admin "$FIX_AUTH" >/dev/null
q "insert into auth.users (id, email) values
     ('$ADMIN_ID', 'admin@example.test'), ('$USER_ID', 'user@example.test')" >/dev/null

echo
echo "1. Apply 0001 then 0002 as role postgres (as on hosted Supabase)"
run_ok "0001 ran" postgres "$M1"
run_ok "0002 ran" postgres "$UP"
expect_eq "7 tables exist in public" "7" \
  "$(q "select count(*) from pg_tables where schemaname = 'public'")"
expect_eq "RLS enabled on all 7 tables" "7" \
  "$(q "select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity")"
expect_eq "private.is_admin is SECURITY DEFINER with empty search_path" "t|search_path=\"\"" \
  "$(q "select case when prosecdef then 't' else 'f' end || '|' || array_to_string(proconfig, ',') from pg_proc where oid = 'private.is_admin()'::regprocedure")"
expect_eq "anon cannot EXECUTE private.is_admin, authenticated can" "f,t" \
  "$(q "select concat_ws(',', has_function_privilege('anon', 'private.is_admin()', 'EXECUTE'), has_function_privilege('authenticated', 'private.is_admin()', 'EXECUTE'))")"
expect_eq "anon has no USAGE on schema private" "f" \
  "$(q "select has_schema_privilege('anon', 'private', 'USAGE')")"
expect_eq "no TRUNCATE/REFERENCES/TRIGGER for anon or authenticated on any catalog table" "0" \
  "$(q "select count(*) from pg_tables t, unnest(array['anon','authenticated']) r, unnest(array['TRUNCATE','REFERENCES','TRIGGER']) p where t.schemaname = 'public' and has_table_privilege(r, format('public.%I', t.tablename), p)")"
expect_eq "anon privileges are SELECT on categories, products, product_images, product_slug_redirects only" \
  "categories:SELECT,product_images:SELECT,product_slug_redirects:SELECT,products:SELECT" \
  "$(q "select string_agg(table_name || ':' || privilege_type, ',' order by table_name, privilege_type) from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public'")"
out="$(run_file postgres "$UP" || true)"
expect_match "second run of 0002 stops (tables exist) and changes nothing" "already exists" "$out"

echo
echo "2. Import the seed (31 published products) and compare"
if out="$(run_script postgres "$SEED")"; then ok "seed ran"; else bad "seed ran" "$out"; fi
expect_eq "31 products, all published" "31|31" \
  "$(q "select count(*) || '|' || count(*) filter (where status = 'published') from public.products")"
expect_eq "kr-v2-003a is ONE product holding the 003a/003b/003c photos in order" \
  "KR-V2-003a_01_main,KR-V2-003b_01_main,KR-V2-003c_01_main" \
  "$(q "select string_agg(asset_id, ',' order by sort_order) from public.product_images where product_id = 'kr-v2-003a'")"
expect_eq "no product rows for kr-v2-003b / kr-v2-003c" "0" \
  "$(q "select count(*) from public.products where id in ('kr-v2-003b', 'kr-v2-003c')")"
expect_eq "kr-v2-008 is not a separate product (same ring as kr-008)" "0" \
  "$(q "select count(*) from public.products where id = 'test-draft'")"
expect_eq "kr-008 keeps KR-008_01/02 public, KR-V2-008_01-04 kept hidden, in source order" \
  "KR-008_01_main:t:-,KR-008_02_detail:t:-,KR-V2-008_01_main:f:exact-duplicate,KR-V2-008_02_detail:f:exact-duplicate,KR-V2-008_03_detail:f:photo-file-missing,KR-V2-008_04_detail:f:photo-file-missing" \
  "$(q "select string_agg(asset_id || ':' || case when is_public then 't' else 'f' end || ':' || coalesce(hidden_reason, '-'), ',' order by sort_order) from public.product_images where product_id = 'kr-008'")"
expect_eq "kr-008 notes record the merged group" '["KR-V2-008"]' \
  "$(q "select internal_notes -> 'mergedGroups' from public.product_notes where product_id = 'kr-008'")"
expect_eq "anon sees exactly the 2 kr-008 photos shown on the website today" "KR-008_01_main,KR-008_02_detail" \
  "$(as_role anon "$ANON" "select string_agg(asset_id, ',' order by sort_order) from public.product_images where product_id = 'kr-008';")"
expect_eq "every seeded row is in audit_log with context phase2-seed" \
  "$(q "select (select count(*) from public.categories) + (select count(*) from public.products) + (select count(*) from public.product_notes) + (select count(*) from public.product_images)")" \
  "$(q "select count(*) from public.audit_log where context = 'phase2-seed' and action = 'INSERT'")"
if compare_db; then ok "comparison script: database matches src/data exactly"; else bad "comparison script" "$out"; fi
printf '%s\n' "$out" | sed 's/^/        /'
out="$(run_script postgres "$SEED" || true)"
expect_match "running the seed again is refused" "catalog tables are not empty" "$out"
expect_eq "and nothing was added" "31" "$(q "select count(*) from public.products")"

echo
echo "3. The comparison script catches differences"
q "update public.products set name = name || ' ' where id = 'kr-001'" >/dev/null
if compare_db; then bad "detects a changed product name" "$out"; else expect_match "detects a changed product name" "kr-001.name" "$out"; fi
q "update public.products set name = rtrim(name) where id = 'kr-001'" >/dev/null
q "update public.product_images set product_id = 'kr-v2-005', sort_order = 50 where asset_id = 'KR-V2-003b_01_main'" >/dev/null
if compare_db; then bad "detects a photo moved to another product" "$out"; else expect_match "detects a photo moved to another product" "KR-V2-003b_01_main" "$out"; fi
q "update public.product_images set product_id = 'kr-v2-003a', sort_order = 1 where asset_id = 'KR-V2-003b_01_main'" >/dev/null
q "update public.product_images set sort_order = 99 where product_id = 'kr-001' and asset_id = 'KR-001_01_main'" >/dev/null
if compare_db; then bad "detects a changed photo order" "$out"; else expect_match "detects a changed photo order" "sort_order" "$out"; fi
q "update public.product_images set sort_order = 0 where product_id = 'kr-001' and asset_id = 'KR-001_01_main'" >/dev/null
q "update public.product_notes set internal_notes = internal_notes - 'note' where product_id = 'kr-003'" >/dev/null
if compare_db; then bad "detects changed internal notes" "$out"; else expect_match "detects changed internal notes" "internal_notes" "$out"; fi
q "update public.product_notes n set internal_notes = (select new_data -> 'internal_notes' from public.audit_log where table_name = 'product_notes' and record_id = 'kr-003' and action = 'INSERT') where product_id = 'kr-003'" >/dev/null
q "update public.product_images set is_public = true, hidden_reason = null, alt = 'x' where asset_id = 'KR-V2-008_01_main'" >/dev/null
if compare_db; then bad "detects a merged photo made public" "$out"; else expect_match "detects a merged photo made public (merge check)" "merged photos must stay hidden" "$out"; fi
q "update public.product_images set is_public = false, hidden_reason = 'exact-duplicate', alt = null where asset_id = 'KR-V2-008_01_main'" >/dev/null
q "update public.product_notes set internal_notes = internal_notes - 'mergedGroups' where product_id = 'kr-008'" >/dev/null
if compare_db; then bad "detects lost merge history" "$out"; else expect_match "detects lost merge history (merge check)" "notes.mergedGroups should be" "$out"; fi
q "update public.product_notes set internal_notes = internal_notes || '{\"mergedGroups\":[\"KR-V2-008\"]}' where product_id = 'kr-008'" >/dev/null
if compare_db; then ok "matches again after the changes are undone"; else bad "matches again after undo" "$out"; fi

echo
echo "4. Public (anon) access"
# The seed has no draft, so the test adds one (removed again before the final comparison).
q "insert into public.products (id, slug, sort_order) values ('test-draft', 'test-draft', 999);
   insert into public.product_images (product_id, asset_id, sort_order, src, width, height, alt)
   values ('test-draft', 'TEST_01', 0, '/images/test.jpg', 1, 1, 'test')" >/dev/null
expect_eq "anon sees 31 published products, not the draft" "31" \
  "$(as_role anon "$ANON" "select count(*) from public.products;")"
expect_eq "anon cannot see the draft" "0" \
  "$(as_role anon "$ANON" "select count(*) from public.products where id = 'test-draft';")"
expect_eq "anon sees only public photos of published products (60)" "60" \
  "$(as_role anon "$ANON" "select count(*) from public.product_images;")"
expect_eq "which is every public photo of a published product" \
  "$(q "select count(*) from public.product_images i join public.products p on p.id = i.product_id where i.is_public and p.status = 'published'")" \
  "$(as_role anon "$ANON" "select count(*) from public.product_images;")"
expect_eq "anon sees 6 categories" "6" "$(as_role anon "$ANON" "select count(*) from public.categories;")"
expect_match "anon cannot read product_notes" "permission denied" \
  "$(as_role anon "$ANON" "select count(*) from public.product_notes;")"
expect_match "anon cannot read admin_users" "permission denied" \
  "$(as_role anon "$ANON" "select count(*) from public.admin_users;")"
expect_match "anon cannot read audit_log" "permission denied" \
  "$(as_role anon "$ANON" "select count(*) from public.audit_log;")"
expect_match "anon cannot update products" "permission denied" \
  "$(as_role anon "$ANON" "update public.products set name = 'x';")"
expect_match "anon cannot insert products" "permission denied" \
  "$(as_role anon "$ANON" "insert into public.products (id, slug, sort_order) values ('x', 'x', 999);")"
expect_match "anon cannot truncate" "permission denied" \
  "$(as_role anon "$ANON" "truncate public.products cascade;")"
expect_match "anon cannot call private.is_admin()" "permission denied" \
  "$(as_role anon "$ANON" "select private.is_admin();")"

echo
echo "5. Signed-in user who is NOT an admin"
expect_eq "sees published products only" "31" \
  "$(as_role authenticated "$USER_AAL2" "select count(*) from public.products;")"
expect_eq "sees no product_notes rows" "0" \
  "$(as_role authenticated "$USER_AAL2" "select count(*) from public.product_notes;")"
expect_eq "sees no audit_log rows" "0" \
  "$(as_role authenticated "$USER_AAL2" "select count(*) from public.audit_log;")"
expect_eq "update changes 0 rows" "0" \
  "$(as_role authenticated "$USER_AAL2" "with u as (update public.products set name = 'x' where id = 'kr-001' returning 1) select count(*) from u;")"
expect_match "insert is refused by RLS" "row-level security" \
  "$(as_role authenticated "$USER_AAL2" "insert into public.categories (id, slug, name_th, name_en, status, sort_order) values ('x', 'x', 'x', 'x', 'pending', 99);")"
expect_match "cannot make itself an admin" "permission denied" \
  "$(as_role authenticated "$USER_AAL2" "insert into public.admin_users (user_id) values ('$USER_ID');")"
expect_match "truncate is refused" "permission denied" \
  "$(as_role authenticated "$USER_AAL2" "truncate public.audit_log;")"

echo
echo "6. Admin"
q "insert into public.admin_users (user_id, role, note) values ('$ADMIN_ID', 'owner', 'test admin')" >/dev/null
expect_eq "admin without MFA (aal1) is not treated as admin" "false|31" \
  "$(as_role authenticated "$ADMIN_AAL1" "select private.is_admin() || '|' || (select count(*) from public.products);")"
expect_match "admin without MFA cannot insert" "row-level security" \
  "$(as_role authenticated "$ADMIN_AAL1" "insert into public.categories (id, slug, name_th, name_en, status, sort_order) values ('x', 'x', 'x', 'x', 'pending', 99);")"
expect_eq "admin with MFA (aal2) sees all 32 products (draft included) and all 31 notes" "true|32|31" \
  "$(as_role authenticated "$ADMIN_AAL2" "select private.is_admin() || '|' || (select count(*) from public.products) || '|' || (select count(*) from public.product_notes);")"
expect_eq "admin sees all 89 photo rows, hidden ones and the draft's included" "89" \
  "$(as_role authenticated "$ADMIN_AAL2" "select count(*) from public.product_images;")"
out="$(as_role authenticated "$ADMIN_AAL2" "update public.products set description = 'ทดสอบ', confirmed_description = true where id = 'test-draft';")"
expect_eq "admin can update a product" "ทดสอบ" "$(q "select description from public.products where id = 'test-draft'")"
expect_eq "the update is in audit_log with the admin's user id, role and old/new values" \
  "$ADMIN_ID|authenticated|UPDATE|null|ทดสอบ" \
  "$(q "select actor_id || '|' || actor_role || '|' || action || '|' || coalesce(old_data ->> 'description', 'null') || '|' || (new_data ->> 'description') from public.audit_log where table_name = 'products' and record_id = 'test-draft' order by id desc limit 1")"
expect_eq "admin can read the audit log" "t" \
  "$(as_role authenticated "$ADMIN_AAL2" "select count(*) > 0 from public.audit_log;")"
expect_match "admin cannot change admin_users through the API" "permission denied" \
  "$(as_role authenticated "$ADMIN_AAL2" "insert into public.admin_users (user_id) values ('$USER_ID');")"
expect_match "admin cannot edit audit_log" "permission denied" \
  "$(as_role authenticated "$ADMIN_AAL2" "delete from public.audit_log;")"
expect_match "even the table owner cannot delete audit_log rows" "append-only" \
  "$(docker exec -i "$NAME" psql -X -A -t -U postgres -d "$DB" -c "delete from public.audit_log" 2>&1 || true)"
expect_match "even the table owner cannot truncate audit_log" "append-only" \
  "$(docker exec -i "$NAME" psql -X -A -t -U postgres -d "$DB" -c "truncate public.audit_log" 2>&1 || true)"
q "update public.products set description = null, confirmed_description = false where id = 'test-draft'" >/dev/null

echo
echo "7. Data rules (mirror src/data/validate.ts)"
expect_match "a name cannot exist without confirmed_name" "products_name_confirmed" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set confirmed_name = false where id = 'kr-001';")"
expect_match "cannot publish without a confirmed name and category" "products_published_needs_name_and_category" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set status = 'published' where id = 'test-draft';")"
expect_match "unknown category is refused" "foreign key" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set category_id = 'nope' where id = 'kr-001';")"
expect_match "a category in use cannot be deleted" "foreign key" \
  "$(as_role authenticated "$ADMIN_AAL2" "delete from public.categories where id = 'gold';")"
expect_match "a photo-unverified product cannot get a product code" "products_unverified_photo_has_no_code" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set verification = 'photo-needs-owner-confirmation' where id = 'kr-017'; update public.products set product_code = 'X1', confirmed_product_code = true where id = 'kr-017';")"
expect_match "a public photo needs alt text" "product_images_public_has_alt" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.product_images set alt = null where product_id = 'kr-001' and sort_order = 0;")"
expect_match "the same photo cannot be added twice to a product" "product_images_asset_once" \
  "$(as_role authenticated "$ADMIN_AAL2" "insert into public.product_images (product_id, asset_id, sort_order, src, width, height, alt) values ('kr-001', 'KR-001_01_main', 50, '/images/x.jpg', 1, 1, 'x');")"
q "delete from public.products where id = 'test-draft'" >/dev/null
if compare_db; then ok "after all refused changes the data still matches src/data"; else bad "data unchanged after refused writes" "$out"; fi

echo
echo "7b. PR #11 review fixes: one SELECT policy per role, FK indexes, specs, slug redirects"
expect_eq "no two permissive policies for the same table, role and command (advisor multiple_permissive_policies)" "0" \
  "$(q "select count(*) from (select p.tablename, r, c from pg_policies p, unnest(p.roles) r, unnest(case when p.cmd = 'ALL' then array['SELECT','INSERT','UPDATE','DELETE'] else array[p.cmd] end) c where p.schemaname = 'public' and p.permissive = 'PERMISSIVE' group by 1, 2, 3 having count(*) > 1) x")"
expect_eq "products and product_images: anon and authenticated each have exactly one SELECT policy" \
  "product_images:anon:product_images_public_read,product_images:authenticated:product_images_authenticated_read,products:anon:products_public_read,products:authenticated:products_authenticated_read" \
  "$(q "select string_agg(tablename || ':' || r || ':' || policyname, ',' order by tablename, r) from pg_policies, unnest(roles) r where schemaname = 'public' and tablename in ('products', 'product_images') and cmd = 'SELECT'")"
expect_eq "every foreign key in public has an index on its columns (advisor unindexed_foreign_keys)" "0" \
  "$(q "select count(*) from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] = c.conkey)")"
expect_eq "no duplicate indexes on catalog tables (advisor duplicate_index)" "0" \
  "$(q "select count(*) from (select 1 from pg_index i join pg_class c on c.oid = i.indrelid where c.relnamespace = 'public'::regnamespace group by i.indrelid, i.indkey::text, i.indclass::text, coalesce(pg_get_expr(i.indexprs, i.indrelid), ''), coalesce(pg_get_expr(i.indpred, i.indrelid), '') having count(*) > 1) d")"
expect_eq "index products_category_id_idx exists on products(category_id)" "CREATE INDEX products_category_id_idx ON public.products USING btree (category_id)" \
  "$(q "select pg_get_indexdef('public.products_category_id_idx'::regclass)")"
expect_eq "signed-in non-admin still sees exactly the 60 public photos" "60" \
  "$(as_role authenticated "$USER_AAL2" "select count(*) from public.product_images;")"
expect_eq "admin without MFA (aal1) still sees only 31 products and 60 photos" "31|60" \
  "$(as_role authenticated "$ADMIN_AAL1" "select (select count(*) from public.products) || '|' || (select count(*) from public.product_images);")"
expect_eq "admin with MFA (aal2) still sees all 88 photo rows" "88" \
  "$(as_role authenticated "$ADMIN_AAL2" "select count(*) from public.product_images;")"

expect_eq "no product repeats a dedicated spec inside attributes" "0" \
  "$(q "select count(*) from public.products where jsonb_path_exists(attributes, '\$[*] ? (@.label == \"วัสดุ\" || @.label == \"น้ำหนักทอง\" || @.label == \"น้ำหนักเพชร\" || @.label == \"ไซซ์\")')")"
expect_eq "9 spec values in dedicated columns, 4 additional specs in attributes (13 in total, as on the website)" "9|4" \
  "$(q "select sum(num_nonnulls(material, gold_weight, diamond_weight, ring_size)) || '|' || sum(jsonb_array_length(attributes)) from public.products")"
expect_eq "kr-009 keeps its four specs in the dedicated columns and nothing in attributes" "ทองคำ 18K|6.5 กรัม|40 ตัง|60|[]" \
  "$(q "select concat_ws('|', material, gold_weight, diamond_weight, ring_size, attributes::text) from public.products where id = 'kr-009'")"
expect_match "a dedicated spec cannot be stored again in attributes" "products_attributes_no_dedicated" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set attributes = attributes || '[{\"label\":\"ไซซ์\",\"value\":\"52\"}]' where id = 'kr-001';")"
expect_match "an additional spec must have a text label and value" "products_attributes_shape" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set attributes = '[{\"label\":\"x\"}]' where id = 'kr-001';")"
expect_match "a dedicated spec column cannot be blank" "products_ring_size_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set ring_size = ' ' where id = 'kr-009';")"
# W1 (owner-approved): blank = whitespace of any kind, the same rule (\s) for
# the dedicated spec columns and for the label/value of an additional spec.
expect_match "a dedicated spec column cannot be only a tab" "products_material_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set material = E'\\t' where id = 'kr-009';")"
expect_match "a dedicated spec column cannot be only newlines and spaces" "products_gold_weight_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set gold_weight = E' \\n\\r\\n ' where id = 'kr-009';")"
expect_match "a dedicated spec column cannot be an empty string" "products_diamond_weight_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set diamond_weight = '' where id = 'kr-009';")"
expect_match "an additional spec label cannot be only a tab" "products_attributes_shape" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set attributes = jsonb_build_array(jsonb_build_object('label', E'\\t', 'value', 'x')) where id = 'kr-001';")"
expect_match "an additional spec value cannot be only a newline" "products_attributes_shape" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set attributes = jsonb_build_array(jsonb_build_object('label', 'x', 'value', E'\\n')) where id = 'kr-001';")"
expect_eq "every current spec value passes the whitespace rule (13 values)" "13" \
  "$(q "select (select count(*) from public.products p, lateral (values (p.material), (p.gold_weight), (p.diamond_weight), (p.ring_size)) v(x) where x is not null and x !~ '^\\s*\$') + (select count(*) from public.products p, jsonb_array_elements(p.attributes) a where a->>'label' !~ '^\\s*\$' and a->>'value' !~ '^\\s*\$')")"

expect_eq "product_slug_redirects is empty after the seed" "0" "$(q "select count(*) from public.product_slug_redirects")"
as_role authenticated "$ADMIN_AAL2" "update public.products set slug = 'rolex-oyster-perpetual-41' where id = 'kr-001';" >/dev/null
expect_eq "changing a slug records the old slug as a redirect to the product" "kr-001>kr-001" \
  "$(q "select string_agg(old_slug || '>' || product_id, ',') from public.product_slug_redirects")"
expect_eq "anon can read the redirect of a published product" "kr-001" \
  "$(as_role anon "$ANON" "select old_slug from public.product_slug_redirects;")"
expect_eq "the redirect is in audit_log with the admin's user id" "$ADMIN_ID" \
  "$(q "select actor_id from public.audit_log where table_name = 'product_slug_redirects' and record_id = 'kr-001' and action = 'INSERT' order by id desc limit 1")"
expect_match "another product cannot take an old slug" "old URL of product kr-001" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set slug = 'kr-001' where id = 'kr-002';")"
expect_match "a new product cannot use an old slug" "old URL of product kr-001" \
  "$(as_role authenticated "$ADMIN_AAL2" "insert into public.products (id, slug, sort_order) values ('test-x', 'kr-001', 998);")"
expect_match "a redirect cannot shadow a live slug" "live slug of a product" \
  "$(as_role authenticated "$ADMIN_AAL2" "insert into public.product_slug_redirects (old_slug, product_id) values ('kr-002', 'kr-001');")"
expect_match "anon cannot add a redirect" "permission denied" \
  "$(as_role anon "$ANON" "insert into public.product_slug_redirects (old_slug, product_id) values ('old-x', 'kr-001');")"
expect_match "a signed-in non-admin cannot add a redirect" "row-level security" \
  "$(as_role authenticated "$USER_AAL2" "insert into public.product_slug_redirects (old_slug, product_id) values ('old-x', 'kr-001');")"
q "insert into public.products (id, slug, sort_order) values ('test-draft2', 'test-draft2', 997);
   update public.products set slug = 'test-draft2-new' where id = 'test-draft2'" >/dev/null
expect_eq "redirects of a draft are hidden from anon and non-admins, visible to the admin" "0|0|1" \
  "$(as_role anon "$ANON" "select count(*) from public.product_slug_redirects where product_id = 'test-draft2';")|$(as_role authenticated "$USER_AAL2" "select count(*) from public.product_slug_redirects where product_id = 'test-draft2';")|$(as_role authenticated "$ADMIN_AAL2" "select count(*) from public.product_slug_redirects where product_id = 'test-draft2';")"
q "delete from public.products where id = 'test-draft2'" >/dev/null
expect_eq "deleting a product removes its redirects" "0" \
  "$(q "select count(*) from public.product_slug_redirects where product_id = 'test-draft2'")"
as_role authenticated "$ADMIN_AAL2" "update public.products set slug = 'kr-001' where id = 'kr-001';" >/dev/null
expect_eq "moving back to its own old slug makes that URL live again and redirects the newer one" "rolex-oyster-perpetual-41>kr-001" \
  "$(q "select string_agg(old_slug || '>' || product_id, ',') from public.product_slug_redirects")"
q "delete from public.product_slug_redirects" >/dev/null
if compare_db; then ok "after the review-fix tests are undone the data still matches src/data"; else bad "data matches after review-fix tests" "$out"; fi

echo
echo "7c. 0003 (W-1b): service_role cannot TRUNCATE"
TABLES7="categories products product_notes product_images product_slug_redirects admin_users audit_log"
sr_priv_count() { # privilege -> number of the 7 tables on which service_role has it
  q "select count(*) from unnest(string_to_array('$TABLES7', ' ')) t where has_table_privilege('service_role', format('public.%I', t), '$1')"
}
# Run as service_role in a transaction that is always rolled back.
as_service_role() { # sql
  docker exec -i "$NAME" psql -X -A -t -q -U postgres -d "$DB" 2>&1 <<SQL || true
begin;
set local role service_role;
$1
rollback;
SQL
}
rows_before="$(q "select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)")"
expect_eq "before 0003: service_role has TRUNCATE on all 7 tables" "7" "$(sr_priv_count TRUNCATE)"
# ACLs as read on Project A after 0002 (2026-12-04): the fixture must match.
expect_eq "before 0003: audit_log ACL for service_role matches Project A (rDxtm)" "service_role=rDxtm/postgres" \
  "$(q "select a from unnest((select relacl from pg_class where oid = 'public.audit_log'::regclass)::text[]) a where a like 'service_role=%'")"
expect_eq "before 0003: products ACL for service_role matches Project A (arwdDxtm)" "service_role=arwdDxtm/postgres" \
  "$(q "select a from unnest((select relacl from pg_class where oid = 'public.products'::regclass)::text[]) a where a like 'service_role=%'")"
run_ok "0003 ran" postgres "$M3"
run_ok "0003 is safe to run twice" postgres "$M3"
expect_eq "service_role has TRUNCATE on 0 tables" "0" "$(sr_priv_count TRUNCATE)"
for t in $TABLES7; do
  expect_match "service_role cannot truncate $t" "permission denied" \
    "$(as_service_role "truncate public.$t cascade;")"
done
expect_eq "service_role still has SELECT on all 7 tables" "7" "$(sr_priv_count SELECT)"
TABLES6="categories products product_notes product_images product_slug_redirects admin_users"
for p in INSERT UPDATE DELETE; do
  expect_eq "service_role still has $p on the 6 catalog tables" "6" \
    "$(q "select count(*) from unnest(string_to_array('$TABLES6', ' ')) t where has_table_privilege('service_role', format('public.%I', t), '$p')")"
done
expect_eq "service_role cannot INSERT, UPDATE or DELETE audit_log (as on Project A)" "f|f|f" \
  "$(q "select has_table_privilege('service_role', 'public.audit_log', 'INSERT')::text || '|' || has_table_privilege('service_role', 'public.audit_log', 'UPDATE')::text || '|' || has_table_privilege('service_role', 'public.audit_log', 'DELETE')::text" | sed 's/false/f/g; s/true/t/g')"
expect_eq "after 0003: audit_log ACL for service_role matches Project A (rxtm)" "service_role=rxtm/postgres" \
  "$(q "select a from unnest((select relacl from pg_class where oid = 'public.audit_log'::regclass)::text[]) a where a like 'service_role=%'")"
expect_eq "service_role can still read every product" "31" \
  "$(as_service_role "select count(*) from public.products;")"
expect_match "service_role can still update a product (rolled back)" "kr-008" \
  "$(as_service_role "update public.products set name = name where id = 'kr-008' returning id;")"
expect_eq "anon and authenticated have no TRUNCATE (unchanged)" "0" \
  "$(q "select count(*) from unnest(string_to_array('$TABLES7', ' ')) t, unnest(array['anon','authenticated']) r where has_table_privilege(r, format('public.%I', t), 'TRUNCATE')")"
expect_eq "the owner postgres keeps TRUNCATE" "7" \
  "$(q "select count(*) from unnest(string_to_array('$TABLES7', ' ')) t where has_table_privilege('postgres', format('public.%I', t), 'TRUNCATE')")"
expect_eq "no rows changed by 0003" "$rows_before" \
  "$(q "select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)")"
run_ok "0003 rollback ran" postgres "$M3_DOWN"
expect_eq "after 0003 rollback: service_role has TRUNCATE on all 7 tables again" "7" "$(sr_priv_count TRUNCATE)"
run_ok "0003 rollback is safe to run twice" postgres "$M3_DOWN"
run_ok "0003 re-applies after rollback" postgres "$M3"
expect_eq "after re-apply: service_role has TRUNCATE on 0 tables" "0" "$(sr_priv_count TRUNCATE)"

echo
echo "7d. 0004 (W2): spec text is cleaned before saving, refused if still wrong"
# Fingerprints taken before 0004 and checked again after it and after its rollback.
SPECS_SQL="select md5(string_agg(id || '|' || coalesce(material, '~') || '|' || coalesce(gold_weight, '~') || '|' || coalesce(diamond_weight, '~') || '|' || coalesce(ring_size, '~') || '|' || attributes::text || '|' || updated_at::text, E'\n' order by id)) from public.products where id not like 'test-%'"
ACL_SQL="select md5(string_agg(c.relname || ':' || c.relrowsecurity || ':' || coalesce(c.relacl::text, ''), ';' order by c.relname)) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'"
POL_SQL="select count(*) || ':' || md5(string_agg(tablename || policyname || cmd || array_to_string(roles, ',') || coalesce(qual, '') || coalesce(with_check, ''), ';' order by tablename, policyname)) from pg_policies"
AUTH_SQL="select md5(string_agg(c.relname || ':' || coalesce(c.relacl::text, ''), ';' order by c.relname)) || ':' || (select count(*) from auth.users) from pg_class c where c.relnamespace = 'auth'::regnamespace"
FN_ACL_SQL="select md5(string_agg(p.oid::regprocedure::text || ':' || coalesce(p.proacl::text, ''), ';' order by p.oid::regprocedure::text)) from pg_proc p where p.pronamespace in ('private'::regnamespace, 'public'::regnamespace) and p.proname not in ('spec_clean', 'spec_key', 'normalized_specs', 'normalize_product_specs')"
COUNTS_SQL="select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)"
specs_before="$(q "$SPECS_SQL")"; acl_before="$(q "$ACL_SQL")"; pol_before="$(q "$POL_SQL")"
auth_before="$(q "$AUTH_SQL")"; fn_acl_before="$(q "$FN_ACL_SQL")"; counts_before="$(q "$COUNTS_SQL")"
run_ok "0004 ran" postgres "$M4"
expect_eq "0004 changed no product spec, column or updated_at (31 products, byte for byte)" "$specs_before" "$(q "$SPECS_SQL")"
expect_eq "0004 added no row anywhere (products/images/admins/audit_log)" "$counts_before" "$(q "$COUNTS_SQL")"
expect_eq "0004 changed no table grant and no RLS flag" "$acl_before" "$(q "$ACL_SQL")"
expect_eq "0004 changed no RLS policy" "$pol_before" "$(q "$POL_SQL")"
expect_eq "0004 changed nothing in schema auth" "$auth_before" "$(q "$AUTH_SQL")"
expect_eq "0004 changed no existing function's grants" "$fn_acl_before" "$(q "$FN_ACL_SQL")"
if compare_db; then ok "after 0004 the data still matches src/data"; else bad "compare after 0004" "$out"; fi
expect_eq "trigger normalize_specs is BEFORE INSERT OR UPDATE OF the 5 spec columns" \
  "normalize_specs|attributes,diamond_weight,gold_weight,material,ring_size" \
  "$(q "select t.tgname || '|' || string_agg(a.attname, ',' order by a.attname) from pg_trigger t join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any (t.tgattr) where t.tgrelid = 'public.products'::regclass and t.tgname = 'normalize_specs' and t.tgtype & 2 = 2 group by t.tgname")"
expect_eq "no API role can EXECUTE the 4 new functions" "0" \
  "$(q "select count(*) from pg_proc p, unnest(array['anon','authenticated','service_role']) r where p.pronamespace = 'private'::regnamespace and p.proname in ('spec_clean', 'spec_key', 'normalized_specs', 'normalize_product_specs') and has_function_privilege(r, p.oid, 'EXECUTE')")"
expect_eq "all 4 new functions have an empty search_path; only the trigger is SECURITY DEFINER" \
  "normalize_product_specs:t,normalized_specs:f,spec_clean:f,spec_key:f" \
  "$(q "select string_agg(proname || ':' || case when prosecdef then 't' else 'f' end, ',' order by proname) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('spec_clean', 'spec_key', 'normalized_specs', 'normalize_product_specs') and proconfig = array['search_path=\"\"']")"
expect_match "anon cannot call private.spec_clean" "permission denied" \
  "$(as_role anon "$ANON" "select private.spec_clean('x');")"

# spec_clean / spec_key on their own
expect_eq "cleaning: NBSP, tab, ZWSP and edge spaces" "ทองคำ 18K" \
  "$(q "select private.spec_clean(E'  ​ทองคำ  \t18K　 ')")"
expect_eq "Thai with tone marks is kept byte for byte" "t" \
  "$(q "select private.spec_clean('น้ำหนักรวม 15 ตัง (ไซซ์)') = 'น้ำหนักรวม 15 ตัง (ไซซ์)'")"
expect_eq "NFC, not NFKC: sara am stays one character and nikhahit+sara aa is not rewritten" "1|2" \
  "$(q "select char_length(private.spec_clean(E'ำ')) || '|' || char_length(private.spec_clean(E'ํา'))")"
expect_eq "NFC composes decomposed characters (e + combining acute -> é)" "1" \
  "$(q "select char_length(private.spec_clean(E'é'))")"
expect_eq "ZWJ is kept (emoji sequences stay whole)" "5" \
  "$(q "select char_length(private.spec_clean(E'\U0001F468‍\U0001F469‍\U0001F467'))")"
expect_eq "spec_key matches nikhahit+sara aa, case and spaces" "true|true|true" \
  "$(q "select (private.spec_key(E'น้ําหนักทอง') = private.spec_key('น้ำหนักทอง')) || '|' || (private.spec_key(' Ring  SIZE ') = 'ringsize') || '|' || (private.spec_key('น้ำหนัก ทอง') = private.spec_key('น้ำหนักทอง'))")"

# Writes through the API as an admin (aal2), with RLS and the audit log.
q "insert into public.products (id, slug, sort_order) values ('test-specs', 'test-specs', 996)" >/dev/null
admin_upd() { as_role authenticated "$ADMIN_AAL2" "update public.products set $1 where id = 'test-specs';"; }
last_audit() { q "select action || '|' || ($1) from public.audit_log where table_name = 'products' and record_id = '$2' order by id desc limit 1"; }
out="$(admin_upd "material = E'  ทองคำ  18K​  ', ring_size = E'\t60\n', confirmed_attributes = true")"
expect_eq "UPDATE: material and ring_size are saved cleaned" "ทองคำ 18K|60" \
  "$(q "select material || '|' || ring_size from public.products where id = 'test-specs'")"
expect_eq "UPDATE: audit_log records the cleaned values" "UPDATE|ทองคำ 18K|60" \
  "$(last_audit "new_data ->> 'material') || '|' || (new_data ->> 'ring_size'" test-specs)"
J_DIRTY='[{"label":" ขนาดตัวเรือน ","value":"41​  มม."},{"label":"สี","value":"ทอง\t\tชมพู 👨‍👩‍👧"}]'
J_CLEAN="$(q "select '[{\"label\":\"ขนาดตัวเรือน\",\"value\":\"41 มม.\"},{\"label\":\"สี\",\"value\":\"ทอง ชมพู 👨\\u200d👩\\u200d👧\"}]'::jsonb::text")"
out="$(admin_upd "attributes = '$J_DIRTY'::jsonb")"
expect_eq "UPDATE: attributes are saved cleaned, in order, Thai and emoji intact" "$J_CLEAN" \
  "$(q "select attributes::text from public.products where id = 'test-specs'")"
expect_eq "UPDATE: audit_log records the cleaned attributes" "UPDATE|$J_CLEAN" \
  "$(last_audit "(new_data -> 'attributes')::text" test-specs)"
out="$(as_role authenticated "$ADMIN_AAL2" "insert into public.products (id, slug, sort_order, gold_weight, confirmed_attributes, attributes) values ('test-specs2', 'test-specs2', 995, E' 6.6 กรัม ', true, '[{\"label\":\"สำหรับ \",\"value\":\" ผู้หญิง\"}]');")"
expect_eq "INSERT: values are saved cleaned" '6.6 กรัม|[{"label": "สำหรับ", "value": "ผู้หญิง"}]' \
  "$(q "select gold_weight || '|' || attributes::text from public.products where id = 'test-specs2'")"
expect_eq "INSERT: audit_log records the cleaned values" "INSERT|6.6 กรัม" \
  "$(last_audit "new_data ->> 'gold_weight'" test-specs2)"
audit_n="$(q "select count(*) from public.audit_log")"
out="$(admin_upd "description = null")"
expect_eq "an UPDATE of other columns leaves specs alone" "ทองคำ 18K|$J_CLEAN" \
  "$(q "select material || '|' || attributes::text from public.products where id = 'test-specs'")"

# Refused after cleaning (the row keeps its old values)
expect_match "blank after cleaning (NBSP/ZWSP only) is refused" "products_spec_blank" "$(admin_upd "material = E'​  \t'")"
expect_match "blank label after cleaning is refused" "products_spec_blank" "$(admin_upd "attributes = '[{\"label\":\"\\u200b\",\"value\":\"x\"}]'")"
expect_match "a column value over 120 characters is refused" "products_spec_too_long" "$(admin_upd "ring_size = repeat('ก', 121)")"
expect_match "a value over 120 characters is refused" "products_spec_too_long" \
  "$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', 'x', 'value', repeat('ก', 121)))")"
expect_match "a label over 40 characters is refused" "products_spec_too_long" \
  "$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', repeat('ก', 41), 'value', 'x'))")"
out="$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', repeat('ก', 40), 'value', repeat('ข', 120)))")"
expect_eq "label of 40 and value of 120 characters are accepted" "40|120" \
  "$(q "select char_length(attributes -> 0 ->> 'label') || '|' || char_length(attributes -> 0 ->> 'value') from public.products where id = 'test-specs'")"
expect_match "21 additional specs are refused" "products_attributes_too_many" \
  "$(admin_upd "attributes = (select jsonb_agg(jsonb_build_object('label', 'l' || i, 'value', 'v')) from generate_series(1, 21) i)")"
out="$(admin_upd "attributes = (select jsonb_agg(jsonb_build_object('label', 'l' || i, 'value', 'v')) from generate_series(1, 20) i)")"
expect_eq "20 additional specs are accepted" "20" "$(q "select jsonb_array_length(attributes) from public.products where id = 'test-specs'")"
expect_match "an extra key is refused" "products_attributes_item_shape" "$(admin_upd "attributes = '[{\"label\":\"a\",\"value\":\"b\",\"x\":1}]'")"
expect_match "a non-text value is refused" "products_attributes_item_shape" "$(admin_upd "attributes = '[{\"label\":\"a\",\"value\":1}]'")"
expect_match "a non-object item is refused" "products_attributes_item_shape" "$(admin_upd "attributes = '[\"a\"]'")"
expect_match "attributes that are not an array are still refused by 0002" "products_attributes_check" "$(admin_upd "attributes = '{}'")"
expect_match "duplicate labels after cleaning are refused" "products_attributes_duplicate_label" \
  "$(admin_upd "attributes = '[{\"label\":\"สี\",\"value\":\"a\"},{\"label\":\" สี\\u00a0\",\"value\":\"b\"}]'")"
labels="$(node -e "import('$ROOT/supabase/scripts/lib/catalog-source.mjs').then(m => console.log(m.dedicatedSpecs.map(s => s.label).join('\n')))")"
expect_eq "dedicatedSpecs in catalog-source.mjs has the 4 labels 0004 blocks" "วัสดุ|น้ำหนักทอง|น้ำหนักเพชร|ไซซ์" "$(printf '%s' "$labels" | paste -sd '|')"
while IFS= read -r l; do
  expect_match "dedicated label '$l' (from catalog-source.mjs, padded) is refused" "products_attributes_dedicated_label" \
    "$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', E' $l ', 'value', 'x'))")"
done <<< "$labels"
for l in 'ไซส์' 'ขนาดแหวน' 'Size' 'RING  size' 'วัสดุทำ' 'Material' 'น้ำหนักทองคำ' 'Gold Weight' 'น้ำหนักเพชร (กะรัต)' 'diamond weight'; do
  expect_match "synonym '$l' is refused" "products_attributes_dedicated_label" \
    "$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', '$l', 'value', 'x'))")"
done
expect_match "nikhahit+sara aa spelling of a dedicated label is refused" "products_attributes_dedicated_label" \
  "$(admin_upd "attributes = jsonb_build_array(jsonb_build_object('label', E'น้ําหนักทอง', 'value', 'x'))")"
expect_eq "a different spec that only starts like a dedicated one is allowed (วัสดุตัวเรือน)" "วัสดุตัวเรือน" \
  "$(admin_upd "attributes = '[{\"label\":\"วัสดุตัวเรือน\",\"value\":\"สแตนเลส\"}]'" >/dev/null; q "select attributes -> 0 ->> 'label' from public.products where id = 'test-specs'")"
expect_eq "refused writes left no audit_log row (only the accepted ones did)" "4" \
  "$(q "select count(*) - $audit_n from public.audit_log")"
expect_eq "non-admins still cannot write specs (RLS unchanged)" "0" \
  "$(as_role authenticated "$USER_AAL2" "update public.products set material = 'x' where id = 'test-specs' returning 1;" | grep -c '^1$' || true)"

# The guard: 0004 refuses to install when an existing row is not clean.
run_ok "0004 rollback ran" postgres "$M4_DOWN"
expect_eq "after rollback: trigger and the 4 functions are gone" "0|0" \
  "$(q "select (select count(*) from pg_trigger where tgname = 'normalize_specs') || '|' || (select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('spec_clean', 'spec_key', 'normalized_specs', 'normalize_product_specs'))")"
expect_eq "after rollback: data saved while 0004 was in place is unchanged" "สแตนเลส" \
  "$(q "select attributes -> 0 ->> 'value' from public.products where id = 'test-specs'")"
run_ok "0004 rollback is safe to run twice" postgres "$M4_DOWN"
q "update public.products set material = ' ทองคำ 18K' where id = 'test-specs'" >/dev/null
expect_match "0004 aborts when an existing row would change" "0004 aborted: existing product test-specs would be changed" \
  "$(run_file postgres "$M4" || true)"
expect_eq "the aborted 0004 left nothing behind" "0" \
  "$(q "select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('spec_clean', 'spec_key', 'normalized_specs', 'normalize_product_specs')")"
q "update public.products set material = 'ทองคำ 18K', attributes = '[{\"label\":\"size\",\"value\":\"x\"}]' where id = 'test-specs'" >/dev/null
expect_match "0004 aborts when an existing row breaks a rule" "0004 aborted: existing product test-specs breaks a spec rule" \
  "$(run_file postgres "$M4" || true)"
q "delete from public.products where id in ('test-specs', 'test-specs2')" >/dev/null
run_ok "0004 re-applies after rollback" postgres "$M4"
expect_match "after re-apply the trigger works again" "products_spec_blank" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set ring_size = E' ' where id = 'kr-002';")"
expect_eq "the 31 products are byte for byte as before 0004" "$specs_before" "$(q "$SPECS_SQL")"
expect_eq "grants, RLS flags and policies are as before 0004" "$acl_before|$pol_before" "$(q "$ACL_SQL")|$(q "$POL_SQL")"
if compare_db; then ok "the data still matches src/data"; else bad "compare after 0004 tests" "$out"; fi

echo
echo "7e. 0005 (W3): concurrent slug and redirect changes cannot conflict"
# Two real sessions: T1 makes its change and holds the transaction open for 3 s;
# T2 starts only once T1 is inside pg_sleep. Test products tw-* only, so the
# 31 real products are never written.
tx_hold() { # sql seconds -> output of one transaction (errors included)
  docker exec -i "$NAME" psql -X -A -t -q -v ON_ERROR_STOP=1 -U postgres -d "$DB" 2>&1 <<SQL || true
set lock_timeout = '20s';
begin;
$1
select pg_sleep($2);
commit;
SQL
}
result_of() { if grep -q ERROR "$1"; then grep ERROR "$1" | head -1; else echo COMMIT; fi; }
conc() { # sql1 sql2 -> C1, C2 (COMMIT or first ERROR), CW (t if T2 waited for a lock)
  tx_hold "$1" 3 > "$WORK/t1" & local p1=$!
  until [ "$(q "select count(*) from pg_stat_activity where state = 'active' and query like '%pg_sleep(3)%' and pid <> pg_backend_pid()")" = 1 ]; do sleep 0.1; done
  tx_hold "$2" 0 > "$WORK/t2" & local p2=$!
  CW=f
  for _ in $(seq 1 25); do
    if [ "$(q "select count(*) from pg_locks where not granted")" -gt 0 ]; then CW=t; break; fi
    kill -0 "$p2" 2>/dev/null || break
    sleep 0.1
  done
  wait "$p1" "$p2"
  C1="$(result_of "$WORK/t1")"; C2="$(result_of "$WORK/t2")"
}
SPECS5_SQL="${SPECS_SQL} and id not like 'tw-%'"
SHADOW_SQL="select count(*) from public.products p join public.product_slug_redirects r on r.old_slug = p.slug"
tw_reset() {
  q "delete from public.products where id like 'tw-%';
     insert into public.products (id, slug, sort_order)
     select 'tw-' || i, 'tw-' || i, 960 + i from generate_series(1, 8) i" >/dev/null
}
tw_reset

# Without 0005 the race is real (this is what 0005 fixes).
conc "update public.products set slug = 'tw-1-new' where id = 'tw-1';" \
     "update public.products set slug = 'tw-1' where id = 'tw-2';"
expect_eq "before 0005: renaming tw-1 while tw-2 takes its old slug commits both (the race)" "COMMIT|COMMIT|1" "$C1|$C2|$(q "$SHADOW_SQL")"
tw_reset

GUARD_MD5_SQL="select md5(string_agg(proname || ':' || prosrc || ':' || prosecdef::text || ':' || array_to_string(proconfig, ',') || ':' || coalesce(proacl::text, ''), '#' order by proname)) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('guard_product_slug', 'guard_redirect_slug')"
OTHER_FN_SQL="select md5(string_agg(p.oid::regprocedure::text || ':' || p.prosrc || ':' || coalesce(p.proacl::text, ''), '#' order by p.oid::regprocedure::text)) from pg_proc p where p.pronamespace in ('private'::regnamespace, 'public'::regnamespace) and p.proname not in ('guard_product_slug', 'guard_redirect_slug', 'lock_slugs')"
# Triggers on tables in schema public, matched by pg_class.relnamespace (a
# regclass printed as text has no "public." prefix while public is on the
# search_path, so a text filter would match nothing). Ends with the count.
TRIG_SQL="select md5(string_agg(t.tgrelid::regclass::text || '.' || t.tgname || ':' || t.tgtype::text || ':' || t.tgenabled::text || ':' || t.tgfoid::regproc::text || ':' || t.tgattr::text, ',' order by t.tgrelid::regclass::text, t.tgname)) || ':' || count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal and c.relnamespace = 'public'::regnamespace"
TRIG_COUNT_SQL="select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal and c.relnamespace = 'public'::regnamespace"
specs_before="$(q "$SPECS5_SQL")"; acl_before="$(q "$ACL_SQL")"; pol_before="$(q "$POL_SQL")"
auth_before="$(q "$AUTH_SQL")"; guard_before="$(q "$GUARD_MD5_SQL")"; other_fn_before="$(q "$OTHER_FN_SQL")"; trig_before="$(q "$TRIG_SQL")"
expect_eq "before 0005 the trigger check sees all 18 triggers in public (as on Project A)" "18" "$(q "$TRIG_COUNT_SQL")"
expect_eq "the guard fingerprint before 0005 is the 0002 one (0004 is applied)" "$guard_before" "$(q "$GUARD_MD5_SQL")"
run_ok "0005 ran" postgres "$M5"
expect_eq "0005 changed no product (31 products, byte for byte, updated_at included)" "$specs_before" "$(q "$SPECS5_SQL")"
expect_eq "0005 changed no table grant and no RLS flag" "$acl_before" "$(q "$ACL_SQL")"
expect_eq "0005 changed no RLS policy" "$pol_before" "$(q "$POL_SQL")"
expect_eq "0005 changed nothing in schema auth" "$auth_before" "$(q "$AUTH_SQL")"
expect_eq "0005 changed no other function (incl. record_old_slug and the W2 functions) or its grants" "$other_fn_before" "$(q "$OTHER_FN_SQL")"
expect_eq "0005 changed no trigger (names, timing, columns, functions)" "$trig_before" "$(q "$TRIG_SQL")"
expect_eq "after 0005 there are still 18 triggers in public" "18" "$(q "$TRIG_COUNT_SQL")"
expect_eq "W-1b unchanged: service_role has TRUNCATE on 0 of 7 tables" "0" "$(sr_priv_count TRUNCATE)"
expect_match "W2 unchanged: spec cleaning still refuses a blank value" "products_spec_blank" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set material = E' ' where id = 'tw-1';")"
expect_eq "lock_slugs: not SECURITY DEFINER, empty search_path; guards still SECURITY DEFINER with empty search_path" \
  "guard_product_slug:t:search_path=\"\",guard_redirect_slug:t:search_path=\"\",lock_slugs:f:search_path=\"\"" \
  "$(q "select string_agg(proname || ':' || case when prosecdef then 't' else 'f' end || ':' || array_to_string(proconfig, ','), ',' order by proname) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('guard_product_slug', 'guard_redirect_slug', 'lock_slugs')")"
expect_eq "no API role can EXECUTE lock_slugs or the guards" "0" \
  "$(q "select count(*) from pg_proc p, unnest(array['anon','authenticated','service_role']) r where p.pronamespace = 'private'::regnamespace and p.proname in ('guard_product_slug', 'guard_redirect_slug', 'lock_slugs') and has_function_privilege(r, p.oid, 'EXECUTE')")"
expect_match "anon cannot call private.lock_slugs" "permission denied" "$(as_role anon "$ANON" "select private.lock_slugs(array['x']);")"
expect_match "an admin cannot call private.lock_slugs directly" "permission denied" "$(as_role authenticated "$ADMIN_AAL2" "select private.lock_slugs(array['x']);")"

# NULL, empty and unchanged slugs; which locks are taken
locks_after() { # sql -> number of advisory locks this transaction holds afterwards
  docker exec -i "$NAME" psql -X -A -t -q -U postgres -d "$DB" 2>&1 <<SQL | tail -1
begin;
$1
select count(*) from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();
rollback;
SQL
}
expect_eq "lock_slugs(NULL), (array[NULL]) and (empty array) take no lock" "0|0|0" \
  "$(locks_after "select private.lock_slugs(null);")|$(locks_after "select private.lock_slugs(array[null]::text[]);")|$(locks_after "select private.lock_slugs('{}');")"
expect_eq "lock_slugs locks each distinct slug once" "2" "$(locks_after "select private.lock_slugs(array['b', null, 'a', 'b']);")"
expect_eq "UPDATE of another column takes no slug lock" "0" "$(locks_after "update public.products set sort_order = 990 where id = 'tw-1';")"
expect_eq "UPDATE setting the same slug locks it once" "1" "$(locks_after "update public.products set slug = slug where id = 'tw-1';")"
expect_eq "renaming locks the old and the new slug" "2" "$(locks_after "update public.products set slug = 'tw-1-x' where id = 'tw-1';")"
expect_eq "a renamed redirect locks its old and new slug" "2" \
  "$(locks_after "insert into public.product_slug_redirects values ('tw-r', 'tw-1'); update public.product_slug_redirects set old_slug = 'tw-r2' where old_slug = 'tw-r';")"
out="$(as_role authenticated "$ADMIN_AAL2" "update public.products set slug = slug where id = 'tw-1';")"
expect_eq "an UPDATE that keeps the slug adds no redirect" "0" "$(q "select count(*) from public.product_slug_redirects where product_id like 'tw-%'")"
expect_match "a NULL slug is still refused by NOT NULL" "not-null constraint" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set slug = null where id = 'tw-1';")"
expect_match "an empty slug is still refused by its CHECK" "products_slug_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "update public.products set slug = '' where id = 'tw-1';")"
expect_match "an empty redirect slug is still refused by its CHECK" "product_slug_redirects_old_slug_check" \
  "$(as_role authenticated "$ADMIN_AAL2" "insert into public.product_slug_redirects values ('', 'tw-1');")"
out="$(as_role authenticated "$ADMIN_AAL2" "update public.products set slug = 'tw-1-admin' where id = 'tw-1';")"
expect_eq "an admin (aal2) rename still records the redirect" "tw-1>tw-1" \
  "$(q "select old_slug || '>' || product_id from public.product_slug_redirects where product_id like 'tw-%'")"
tw_reset

# S1-S7 with 0005: T2 waits for T1, then sees its committed row.
conc "update public.products set slug = 'tw-1-new' where id = 'tw-1';" \
     "update public.products set slug = 'tw-1' where id = 'tw-2';"
expect_eq "S1 rename + reuse of the freed slug: T2 waits, then is refused" "COMMIT|t|0" "$C1|$CW|$(q "$SHADOW_SQL")"
expect_match "S1 T2 error names the old URL" "old URL of product tw-1" "$C2"
conc "insert into public.product_slug_redirects values ('tw-z', 'tw-3');" \
     "update public.products set slug = 'tw-z' where id = 'tw-4';"
expect_eq "S2 new redirect + same slug: T2 waits, then is refused" "COMMIT|t|0" "$C1|$CW|$(q "$SHADOW_SQL")"
expect_match "S2 T2 error names the old URL" "old URL of product tw-3" "$C2"
conc "update public.products set slug = 'tw-w' where id = 'tw-5';" \
     "insert into public.product_slug_redirects values ('tw-w', 'tw-6');"
expect_eq "S3 new slug + same redirect: T2 waits, then is refused" "COMMIT|t|0" "$C1|$CW|$(q "$SHADOW_SQL")"
expect_match "S3 T2 error names the live slug" "live slug of a product" "$C2"
conc "update public.products set slug = 'tw-same' where id = 'tw-7';" \
     "update public.products set slug = 'tw-same' where id = 'tw-8';"
expect_eq "S4 same slug twice: first commits" "COMMIT|0" "$C1|$(q "$SHADOW_SQL")"
expect_match "S4 second is refused by products_slug_key" "products_slug_key" "$C2"
conc "insert into public.product_slug_redirects values ('tw-dup', 'tw-1');" \
     "insert into public.product_slug_redirects values ('tw-dup', 'tw-2');"
expect_eq "S5 same redirect twice: first commits" "COMMIT|0" "$C1|$(q "$SHADOW_SQL")"
expect_match "S5 second is refused by the primary key" "product_slug_redirects_pkey" "$C2"
conc "insert into public.products (id, slug, sort_order) values ('tw-9', 'tw-np', 969);" \
     "insert into public.product_slug_redirects values ('tw-np', 'tw-3');"
expect_eq "S6 new product + same redirect: T2 waits, then is refused" "COMMIT|t|0" "$C1|$CW|$(q "$SHADOW_SQL")"
expect_match "S6 T2 error names the live slug" "live slug of a product" "$C2"
conc "update public.products set slug = 'tw-6-new' where id = 'tw-6';" \
     "update public.products set slug = (select slug from public.products where id = 'tw-6') where id = 'tw-8';"
expect_eq "S7 rename + another product takes the old slug: T2 waits, then is refused" "COMMIT|t|0" "$C1|$CW|$(q "$SHADOW_SQL")"
expect_match "S7 T2 error names the old URL" "old URL of product tw-6" "$C2"

# Lock order and deadlocks
conc "select private.lock_slugs(array['o-a', 'o-b']);" "select private.lock_slugs(array['o-b', 'o-a']);"
expect_eq "the same slugs in opposite order: T2 waits and both commit (fixed lock order, no deadlock)" "COMMIT|COMMIT|t" "$C1|$C2|$CW"
tw_reset
tx_hold "update public.products set slug = 'dl-a' where id = 'tw-1'; select pg_sleep(1); update public.products set slug = 'dl-b' where id = 'tw-2';" 0 > "$WORK/d1" & dp1=$!
tx_hold "update public.products set slug = 'dl-c' where id = 'tw-2'; select pg_sleep(1); update public.products set slug = 'dl-d' where id = 'tw-1';" 0 > "$WORK/d2" & dp2=$!
wait "$dp1" "$dp2"
expect_eq "crossed multi-statement transactions: Postgres ends one (deadlock detected), one commits, data consistent" \
  "1|1|0" "$(cat "$WORK/d1" "$WORK/d2" | grep -c 'deadlock detected')|$( (grep -L ERROR "$WORK/d1" "$WORK/d2" || true) | wc -l)|$(q "$SHADOW_SQL")"

# Stress: 20 rounds, each from a clean start, of two sessions renaming products
# and adding redirects from the same small slug pool at the same time.
tw_reset
pool=(st-a st-b st-c)
stress_bad=0; stress_timeouts=0; stress_commits=0
for round in $(seq 1 20); do
  tw_reset
  a=${pool[RANDOM % 3]}; b=${pool[RANDOM % 3]}; c=${pool[RANDOM % 3]}; d=${pool[RANDOM % 3]}
  tx_hold "update public.products set slug = '$a-$round' where id = 'tw-1'; select pg_sleep(0.05); insert into public.product_slug_redirects values ('$b', 'tw-2');" 0 > "$WORK/s1" & sp1=$!
  tx_hold "update public.products set slug = '$c' where id = 'tw-3'; select pg_sleep(0.05); insert into public.product_slug_redirects values ('$d-$round', 'tw-4'); update public.products set slug = '$b' where id = 'tw-5';" 0 > "$WORK/s2" & sp2=$!
  wait "$sp1" "$sp2"
  [ "$(q "$SHADOW_SQL")" = 0 ] || stress_bad=$((stress_bad + 1))
  stress_timeouts=$((stress_timeouts + $(cat "$WORK/s1" "$WORK/s2" | grep -c 'lock timeout' || true)))
  stress_commits=$((stress_commits + $( (grep -L ERROR "$WORK/s1" "$WORK/s2" || true) | wc -l)))
done
expect_eq "stress, 20 rounds: no live slug is ever also a redirect, no session hung" "0|0" "$stress_bad|$stress_timeouts"
if [ "$stress_commits" -gt 0 ]; then ok "stress: $stress_commits of 40 transactions committed (the rest were refused, as they should be)"; else bad "stress: nothing committed" ""; fi
expect_eq "every redirect points to an existing product" "0" \
  "$(q "select count(*) from public.product_slug_redirects r where not exists (select 1 from public.products p where p.id = r.product_id)")"

# The data guard, rollback and re-apply
q "delete from public.products where id like 'tw-%'" >/dev/null
run_ok "0005 rollback ran" postgres "$M5_DOWN"
expect_eq "after rollback: the guards match their pre-0005 fingerprint (0002 bodies)" "$guard_before" "$(q "$GUARD_MD5_SQL")"
expect_eq "after rollback: lock_slugs is gone" "0" "$(q "select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname = 'lock_slugs'")"
expect_eq "after rollback: other functions and triggers unchanged" "$other_fn_before|$trig_before" "$(q "$OTHER_FN_SQL")|$(q "$TRIG_SQL")"
expect_eq "after rollback there are still 18 triggers in public" "18" "$(q "$TRIG_COUNT_SQL")"
run_ok "0005 rollback is safe to run twice" postgres "$M5_DOWN"
q "insert into public.products (id, slug, sort_order) values ('tw-1', 'tw-1', 961);
   set session_replication_role = replica;
   insert into public.product_slug_redirects values ('tw-1', 'kr-001');" >/dev/null
expect_match "0005 aborts when a live slug is already a redirect" "0005 aborted: a live product slug is also a redirect" \
  "$(run_file postgres "$M5" || true)"
expect_eq "the aborted 0005 left nothing behind" "0|$guard_before" \
  "$(q "select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname = 'lock_slugs'")|$(q "$GUARD_MD5_SQL")"
q "delete from public.products where id = 'tw-1'; delete from public.product_slug_redirects where old_slug = 'tw-1'" >/dev/null
run_ok "0005 re-applies after rollback" postgres "$M5"
expect_eq "after re-apply: lock_slugs exists again" "1" "$(q "select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname = 'lock_slugs'")"
expect_eq "still 31 real products" "31" "$(q "select count(*) from public.products")"
expect_eq "the 31 products are byte for byte as before 0005" "$specs_before" "$(q "$SPECS5_SQL")"
expect_eq "grants, RLS flags, policies and auth are as before 0005" "$acl_before|$pol_before|$auth_before" "$(q "$ACL_SQL")|$(q "$POL_SQL")|$(q "$AUTH_SQL")"
if compare_db; then ok "the data still matches src/data"; else bad "compare after 0005 tests" "$out"; fi

echo
echo "7f. B1: the website's database reader, as the anon role"
# The query is built from SITE_COLUMNS / SITE_ORDER in src/lib/catalog-rows.ts
# (what the site asks the REST API for) and runs as anon, so RLS and column
# grants apply exactly as on the site. Read only, rolled back.
node "$SITE_CHECK" --sql > "$WORK/site.sql"
out="$(as_role anon "$ANON" "$(cat "$WORK/site.sql")")"
printf '%s\n' "$out" > "$WORK/site.json"
if node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$WORK/site.json" 2>/dev/null; then
  ok "anon can read every column the website asks for"
  expect_eq "anon sees published products / public photos / categories / redirects" "31|60|6|0" \
    "$(node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log([j.products.length,j.product_images.length,j.categories.length,j.product_slug_redirects.length].join("|"))' "$WORK/site.json")"
  if out="$(node "$SITE_CHECK" "$WORK/site.json" 2>&1)"; then ok "the site rebuilt from the database equals the site from src/data"; else bad "site catalog from the database" "$out"; fi
  # The check must catch a difference: one changed name, one dropped photo.
  node -e 'const f=process.argv[1],j=JSON.parse(require("fs").readFileSync(f,"utf8"));j.products[0].name+="x";j.product_images.pop();require("fs").writeFileSync(process.argv[2],JSON.stringify(j))' "$WORK/site.json" "$WORK/site-bad.json"
  out="$(node "$SITE_CHECK" "$WORK/site-bad.json" 2>&1)" && bad "check catches a changed row" "it passed: $out" \
    || expect_match "check catches a changed name and a missing photo" "name: database.*images: database" "$(printf '%s' "$out" | tr '\n' ' ')"
else
  bad "anon export of the website columns" "$out"
fi
expect_match "anon cannot read product_notes" "permission denied" "$(as_role anon "$ANON" "select count(*) from public.product_notes;")"
# A redirect of a published product reaches the site; then undone.
as_role postgres '{}' "insert into public.product_slug_redirects (old_slug, product_id) values ('b1-old-slug', 'kr-017');" >/dev/null
out="$(as_role anon "$ANON" "$(cat "$WORK/site.sql")")"; printf '%s\n' "$out" > "$WORK/site-r.json"
expect_eq "a redirect is visible to anon" "1" \
  "$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).product_slug_redirects.length)' "$WORK/site-r.json" 2>&1)"
if out="$(node "$SITE_CHECK" "$WORK/site-r.json" 2>&1)"; then ok "the redirect points at a current published slug"; else bad "redirect check" "$out"; fi
q "delete from public.product_slug_redirects where old_slug = 'b1-old-slug'" >/dev/null
expect_eq "test redirect removed" "0" "$(q "select count(*) from public.product_slug_redirects")"

echo
echo "7g. Phase 3a Admin UI: the UI's spec rules and its writes, by role"
# (a) src/lib/spec-rules.ts (the UI's copy) gives exactly what 0004 gives.
node "$SPEC_CHECK" --sql > "$WORK/spec.sql"
docker exec -i "$NAME" psql -X -qAt -v ON_ERROR_STOP=1 -U supabase_admin -d "$DB" < "$WORK/spec.sql" > "$WORK/spec.json" 2>&1
if out="$(node "$SPEC_CHECK" "$WORK/spec.json" 2>&1)"; then ok "spec-rules.ts = private.normalized_specs ($out)"; else bad "spec rules parity" "$out"; fi
if out="$(node "$ROOT/supabase/scripts/check-admin-rules.mjs" 2>&1)"; then ok "admin-rules.ts unit checks ($out)"; else bad "admin-rules.ts" "$out"; fi

# (b) The statements the UI sends through PostgREST, run as each role with its
# JWT claims. Every transaction here ROLLS BACK: nothing is kept.
as_role_rb() { # role claims-json sql -> output (errors included), always rolled back
  docker exec -i "$NAME" psql -X -A -t -q -v ON_ERROR_STOP=1 -U postgres -d "$DB" 2>&1 <<SQL || true
begin;
select set_config('request.jwt.claims', '$2', true) \g /dev/null
set local role $1;
$3
rollback;
SQL
}
AUDIT_N0="$(q "select count(*) from public.audit_log")"
UA="$(q "select updated_at from public.products where id = 'kr-017'")"
upd() { # where-extra set-clause -> count of updated rows (UPDATE ... WHERE id AND updated_at, as the UI)
  printf "with u as (update public.products set %s where id = 'kr-017' and updated_at = '%s'%s returning 1) select count(*) from u;" "$1" "$UA" "${2:-}"
}
expect_eq "admin aal2: save with the loaded updated_at changes 1 row" "1" "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "name = name || ' ทดสอบ'")")"
expect_eq "admin aal2: the change is logged with the admin as actor" "$ADMIN_ID|authenticated|UPDATE" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "name = name || ' ทดสอบ'" | sed 's/;$//') \\g /dev/null
select actor_id || '|' || actor_role || '|' || action from public.audit_log where table_name = 'products' and record_id = 'kr-017' order by id desc limit 1;")"
expect_eq "admin aal2: a stale updated_at (someone saved meanwhile) changes 0 rows" "0" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "with u as (update public.products set name = 'x' where id = 'kr-017' and updated_at = '$UA'::timestamptz - interval '1 millisecond' returning 1) select count(*) from u;")"
expect_eq "conflict: after one save, a second save with the old updated_at changes 0 rows" "1|0" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "name = name || ' a'")
$(upd "name = name || ' b'")" | tr '\n' '|' | sed 's/|$//')"
expect_eq "admin aal1 (no MFA): save changes 0 rows" "0" "$(as_role_rb authenticated "$ADMIN_AAL1" "$(upd "name = 'x'")")"
expect_eq "normal user aal2: save changes 0 rows" "0" "$(as_role_rb authenticated "$USER_AAL2" "$(upd "name = 'x'")")"
expect_match "anon: save is refused" "permission denied" "$(as_role_rb anon "$ANON" "$(upd "name = 'x'")")"

# publish / unpublish
expect_eq "admin aal2: unpublish then publish again (each with the new updated_at)" "draft|published" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "update public.products set status = 'draft' where id = 'kr-017' and updated_at = '$UA' returning status;
update public.products set status = 'published' where id = 'kr-017' and updated_at = now() returning status;" | tr '\n' '|' | sed 's/|$//')"
expect_eq "normal user aal2: unpublish changes 0 rows" "0" "$(as_role_rb authenticated "$USER_AAL2" "$(upd "status = 'draft'")")"
expect_eq "admin aal1: unpublish changes 0 rows" "0" "$(as_role_rb authenticated "$ADMIN_AAL1" "$(upd "status = 'draft'")")"

# new draft products
NEW="insert into public.products (id, slug, status, sort_order, name, confirmed_name) values ('admin-ui-test', 'admin-ui-test', 'draft', (select max(sort_order) + 1 from public.products), 'ทดสอบ', true) returning id, status;"
expect_eq "admin aal2: create a draft" "admin-ui-test|draft" "$(as_role_rb authenticated "$ADMIN_AAL2" "$NEW")"
expect_match "admin aal1: create a draft is refused" "row-level security" "$(as_role_rb authenticated "$ADMIN_AAL1" "$NEW")"
expect_match "normal user aal2: create a draft is refused" "row-level security" "$(as_role_rb authenticated "$USER_AAL2" "$NEW")"
expect_match "anon: create a draft is refused" "permission denied" "$(as_role_rb anon "$ANON" "$NEW")"
expect_match "admin aal2: publishing a draft without a category is refused" "products_published_needs_name_and_category" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$NEW
update public.products set status = 'published' where id = 'admin-ui-test';")"
expect_match "admin aal2: an unconfirmed name is refused" "products_name_confirmed" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "confirmed_name = false")")"
expect_match "admin aal2: a dedicated label in attributes is refused (0004 via the UI path)" "products_attributes_dedicated_label" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "attributes = '[{\"label\":\"Ring Size\",\"value\":\"52\"}]', confirmed_attributes = true")")"
expect_eq "admin aal2: changing a slug records the old URL as a redirect" "kr-017-new|1" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(upd "slug = 'kr-017-new'" | sed 's/;$//') \\g /dev/null
select (select slug from public.products where id = 'kr-017') || '|' || (select count(*) from public.product_slug_redirects where old_slug = 'kr-017');")"

# photos: hide (with a reason), show, alt, swap through a free place
PID="$(q "select product_id from public.product_images where is_public group by product_id having count(*) >= 2 order by min(id) limit 1")"
read -r I1 S1 U1 <<<"$(q "select id || ' ' || sort_order || ' ' || replace(updated_at::text, ' ', 'T') from public.product_images where product_id = '$PID' and is_public order by sort_order limit 1")"
read -r I2 S2 U2 <<<"$(q "select id || ' ' || sort_order || ' ' || replace(updated_at::text, ' ', 'T') from public.product_images where product_id = '$PID' and is_public order by sort_order offset 1 limit 1")"
IMAX="$(q "select max(sort_order) from public.product_images where product_id = '$PID'")"
img_upd() { # id updated_at set-clause
  printf "with u as (update public.product_images set %s where id = %s and updated_at = '%s' returning 1) select count(*) from u;" "$3" "$1" "$2"
}
expect_eq "admin aal2: hide a photo with a reason" "1" "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "is_public = false, hidden_reason = 'near-duplicate'")")"
expect_match "admin aal2: hiding without a reason is refused" "product_images_hidden_has_reason" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "is_public = false")")"
expect_match "admin aal2: showing a photo without alt is refused" "product_images_public_has_alt" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "alt = ' '")")"
expect_eq "admin aal2: edit alt" "1" "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "alt = 'ทดสอบ alt'")")"
expect_eq "admin aal2: hide then show again" "1|1" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "is_public = false, hidden_reason = 'exact-duplicate'")
with u as (update public.product_images set is_public = true, hidden_reason = null where id = $I1 and updated_at = now() returning 1) select count(*) from u;" | tr '\n' '|' | sed 's/|$//')"
expect_match "a one-statement swap breaks the unique photo order (why the UI uses 3 steps)" "product_images_order_once" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "update public.product_images set sort_order = case id when $I1 then $S2 else $S1 end where id in ($I1, $I2);")"
expect_eq "admin aal2: swap in 3 single-row steps (swapPlan)" "1|1|1|$I2,$I1" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$(img_upd "$I1" "$U1" "sort_order = $((IMAX + 1))")
$(img_upd "$I2" "$U2" "sort_order = $S1")
with u as (update public.product_images set sort_order = $S2 where id = $I1 and updated_at = now() returning 1) select count(*) from u;
select string_agg(id::text, ',' order by sort_order) from public.product_images where id in ($I1, $I2);" | tr '\n' '|' | sed 's/|$//')"
expect_eq "normal user aal2: photo change 0 rows" "0" "$(as_role_rb authenticated "$USER_AAL2" "$(img_upd "$I1" "$U1" "alt = 'x'")")"
expect_eq "admin aal1: photo change 0 rows" "0" "$(as_role_rb authenticated "$ADMIN_AAL1" "$(img_upd "$I1" "$U1" "alt = 'x'")")"
expect_match "anon: photo change is refused" "permission denied" "$(as_role_rb anon "$ANON" "$(img_upd "$I1" "$U1" "alt = 'x'")")"

# audit log: the admin reads it; nobody edits it; others cannot read it
expect_eq "admin aal2 reads the audit log" "$AUDIT_N0" "$(as_role_rb authenticated "$ADMIN_AAL2" "select count(*) from public.audit_log;")"
expect_eq "admin aal1 reads no audit rows" "0" "$(as_role_rb authenticated "$ADMIN_AAL1" "select count(*) from public.audit_log;")"
expect_eq "normal user reads no audit rows" "0" "$(as_role_rb authenticated "$USER_AAL2" "select count(*) from public.audit_log;")"
expect_match "anon cannot read the audit log" "permission denied" "$(as_role_rb anon "$ANON" "select count(*) from public.audit_log;")"
expect_match "admin aal2 cannot edit the audit log" "permission denied" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "update public.audit_log set action = 'DELETE' where id = (select max(id) from public.audit_log);")"

# nothing above was kept
expect_eq "every 7g write was rolled back (audit_log count unchanged)" "$AUDIT_N0" "$(q "select count(*) from public.audit_log")"
expect_eq "kr-017 updated_at unchanged" "$UA" "$(q "select updated_at from public.products where id = 'kr-017'")"
if compare_db; then ok "the data still matches src/data after 7g"; else bad "compare after 7g" "$out"; fi
echo
echo "7h. 0007: English catalog text columns (description_en, attributes_en, alt_en)"
ACL7="$(q "$ACL_SQL")"; POL7="$(q "$POL_SQL")"; AUTH7="$(q "$AUTH_SQL")"; FNACL7="$(q "$FN_ACL_SQL")"
TRIG7="$(q "$TRIG_COUNT_SQL")"
ROWS7="$(q "select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)")"
DATA7_SQL="select md5(string_agg(to_jsonb(p)::text, ';' order by id)) from public.products p"
IMG7_SQL="select md5(string_agg(to_jsonb(i)::text, ';' order by id)) from public.product_images i"
EN_COLS_SQL="select count(*) from information_schema.columns where table_schema = 'public' and ((table_name = 'products' and column_name in ('description_en', 'attributes_en', 'confirmed_description_en', 'confirmed_attributes_en')) or (table_name = 'product_images' and column_name = 'alt_en'))"
DATA7="$(q "$DATA7_SQL")"; IMG7="$(q "$IMG7_SQL")"
expect_eq "before 0007: no English text columns" "0" "$(q "$EN_COLS_SQL")"
run_ok "0007 ran" postgres "$M7"
expect_match "0007 is not safe to run twice (it says so)" "already exists" "$(run_file postgres "$M7" || true)"
expect_eq "the 5 new columns exist" "5" "$(q "$EN_COLS_SQL")"
expect_eq "new columns start empty on all 31 products and 88 images" "31|31|31|0|0|88|88" \
  "$(q "select count(*) || '|' || count(*) filter (where description_en is null) || '|' || count(*) filter (where attributes_en = '[]'::jsonb) || '|' || count(*) filter (where confirmed_description_en) || '|' || count(*) filter (where confirmed_attributes_en) || '|' || (select count(*) from public.product_images) || '|' || (select count(*) from public.product_images where alt_en is null) from public.products")"
expect_eq "the existing product data is byte for byte as before (new columns left out)" "$DATA7" \
  "$(q "select md5(string_agg((to_jsonb(p) - 'description_en' - 'attributes_en' - 'confirmed_description_en' - 'confirmed_attributes_en')::text, ';' order by id)) from public.products p")"
expect_eq "the existing image data is byte for byte as before (alt_en left out)" "$IMG7" \
  "$(q "select md5(string_agg((to_jsonb(i) - 'alt_en')::text, ';' order by id)) from public.product_images i")"
expect_eq "rows, grants, RLS flags, policies, function ACLs, triggers and auth are as before 0007" \
  "$ROWS7|$ACL7|$POL7|$FNACL7|$TRIG7|$AUTH7" \
  "$(q "select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)")|$(q "$ACL_SQL")|$(q "$POL_SQL")|$(q "$FN_ACL_SQL")|$(q "$TRIG_COUNT_SQL")|$(q "$AUTH_SQL")"
if compare_db; then ok "the data still matches src/data after 0007"; else bad "compare after 0007" "$out"; fi

# Constraints (each statement runs in a transaction that rolls back)
EN7="update public.products set"
expect_match "description_en without the flag is refused" "products_description_en_confirmed" \
  "$(as_role_rb postgres '{}' "$EN7 description_en = 'A ring.' where id = 'kr-017';")"
expect_eq "description_en with the flag is accepted" "A ring.|t" \
  "$(as_role_rb postgres '{}' "$EN7 description_en = 'A ring.', confirmed_description_en = true where id = 'kr-017' returning description_en, confirmed_description_en;")"
expect_match "a blank description_en is refused (any whitespace)" "products_description_en_not_blank" \
  "$(as_role_rb postgres '{}' "$EN7 description_en = E' \\t\\n', confirmed_description_en = true where id = 'kr-017';")"
expect_match "attributes_en without the flag is refused" "products_attributes_en_confirmed" \
  "$(as_role_rb postgres '{}' "$EN7 attributes_en = '[{\"label\":\"Brand\",\"value\":\"Cartier\"}]' where id = 'kr-017';")"
expect_eq "attributes_en with the flag is accepted" "1" \
  "$(as_role_rb postgres '{}' "$EN7 attributes_en = '[{\"label\":\"Brand\",\"value\":\"Cartier\"}]', confirmed_attributes_en = true where id = 'kr-017' returning jsonb_array_length(attributes_en);")"
expect_match "attributes_en that is not an array is refused" "products_attributes_en_is_array" \
  "$(as_role_rb postgres '{}' "$EN7 attributes_en = '{}', confirmed_attributes_en = true where id = 'kr-017';")"
expect_match "attributes_en with a blank value is refused" "products_attributes_en_shape" \
  "$(as_role_rb postgres '{}' "$EN7 attributes_en = '[{\"label\":\"Brand\",\"value\":\"  \"}]', confirmed_attributes_en = true where id = 'kr-017';")"
expect_match "attributes_en with an item that is not an object is refused" "products_attributes_en_shape" \
  "$(as_role_rb postgres '{}' "$EN7 attributes_en = '[\"Brand\"]', confirmed_attributes_en = true where id = 'kr-017';")"
expect_match "a blank alt_en is refused" "product_images_alt_en_not_blank" \
  "$(as_role_rb postgres '{}' "update public.product_images set alt_en = '  ' where id = (select min(id) from public.product_images);")"
expect_eq "alt_en is accepted without any flag" "Ring on white" \
  "$(as_role_rb postgres '{}' "update public.product_images set alt_en = 'Ring on white' where id = (select min(id) from public.product_images) returning alt_en;")"

# Through the API as each role (RLS and the audit log still apply)
AUD7="update public.products set description_en = 'A ring.', confirmed_description_en = true where id = 'kr-017' returning description_en;"
expect_eq "admin aal2 can save English text" "A ring." "$(as_role_rb authenticated "$ADMIN_AAL2" "$AUD7")"
expect_eq "admin aal2: the save is audited with the new column" "1" \
  "$(as_role_rb authenticated "$ADMIN_AAL2" "$AUD7
select count(*) from public.audit_log where table_name = 'products' and record_id = 'kr-017' and new_data ->> 'description_en' = 'A ring.';" | tail -1)"
expect_eq "admin aal1 saving English text changes 0 rows" "0" \
  "$(as_role_rb authenticated "$ADMIN_AAL1" "with u as ($(printf '%s' "${AUD7%;}" | sed 's/ returning description_en$//') returning 1) select count(*) from u;")"
expect_eq "normal user aal2 saving English text changes 0 rows" "0" \
  "$(as_role_rb authenticated "$USER_AAL2" "with u as ($(printf '%s' "${AUD7%;}" | sed 's/ returning description_en$//') returning 1) select count(*) from u;")"
expect_match "anon cannot save English text" "permission denied" "$(as_role_rb anon "$ANON" "$AUD7")"
expect_eq "anon reads the English columns of published products (empty)" "0" \
  "$(as_role_rb anon "$ANON" "select count(*) from public.products where description_en is not null;")"

# Rollback
run_ok "0007 rollback ran" postgres "$M7_DOWN"
expect_eq "after rollback: the 5 columns are gone" "0" "$(q "$EN_COLS_SQL")"
expect_eq "after rollback: the product and image data are byte for byte as before 0007" "$DATA7|$IMG7" "$(q "$DATA7_SQL")|$(q "$IMG7_SQL")"
expect_eq "after rollback: rows, grants, policies, function ACLs, triggers and auth are as before" \
  "$ROWS7|$ACL7|$POL7|$FNACL7|$TRIG7|$AUTH7" \
  "$(q "select (select count(*) from public.products) || '/' || (select count(*) from public.product_images) || '/' || (select count(*) from public.admin_users) || '/' || (select count(*) from public.audit_log)")|$(q "$ACL_SQL")|$(q "$POL_SQL")|$(q "$FN_ACL_SQL")|$(q "$TRIG_COUNT_SQL")|$(q "$AUTH_SQL")"
run_ok "0007 rollback is safe to run twice" postgres "$M7_DOWN"
run_ok "0007 re-applies after rollback" postgres "$M7"
expect_eq "after re-apply: the 5 columns exist again" "5" "$(q "$EN_COLS_SQL")"
run_ok "0007 rolled back again before the 0005 / 0004 / 0002 rollbacks" postgres "$M7_DOWN"
if compare_db; then ok "the data still matches src/data after 7h"; else bad "compare after 7h" "$out"; fi

run_ok "0005 rolled back first (order: 0005, 0004, then 0002)" postgres "$M5_DOWN"
run_ok "0004 rolled back next" postgres "$M4_DOWN"

echo
echo "8. Rollback"
run_ok "rollback ran" postgres "$DOWN"
expect_eq "no catalog tables left" "0" "$(q "select count(*) from pg_tables where schemaname = 'public'")"
expect_eq "schema private removed" "0" "$(q "select count(*) from pg_namespace where nspname = 'private'")"
expect_eq "0001's fix is untouched (anon still cannot EXECUTE rls_auto_enable)" "f" \
  "$(q "select has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')")"
expect_eq "auth.users untouched" "2" "$(q "select count(*) from auth.users")"
run_ok "rollback is safe to run twice" postgres "$DOWN"
run_ok "0002 re-applies after rollback" postgres "$UP"
if out="$(run_script postgres "$SEED")"; then ok "seed re-imports"; else bad "seed re-imports" "$out"; fi
if compare_db; then ok "comparison passes again after rollback + re-apply"; else bad "comparison after re-apply" "$out"; fi

echo
echo "Result: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
