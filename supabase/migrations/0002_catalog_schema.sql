-- ============================================================================
-- 0002_catalog_schema.sql
-- KAI RICHY, Phase 2: product catalog schema, admin access, RLS, audit log
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Applying it needs separate owner approval.
--          Tested only against a local Postgres 17 container
--          (supabase/tests/0002_catalog_schema.test.sh).
--
-- Creates
--   public.categories      catalog categories (mirrors src/data/categories.ts)
--   public.products        one row per product (mirrors src/data/products.ts)
--   public.product_notes   internal working notes per product (admin only)
--   public.product_images  photos of a product, in display order
--   public.product_slug_redirects  old product URLs (slugs) that must keep
--                          working after a slug change (Phase 3, SEO)
--   public.admin_users     which Supabase Auth users are catalog admins
--   public.audit_log       append-only record of every admin-table change
--   private.is_admin()     true only for a listed admin signed in with MFA (aal2)
--
-- Access model
--   anon / authenticated  read categories, PUBLISHED products, their public
--                         photos and their slug redirects. Never product_notes.
--                         No writes. Each table has exactly one SELECT policy
--                         per role (no overlapping permissive policies).
--   admin                 an authenticated user listed in admin_users whose
--                         session is aal2 (MFA). Reads everything, writes
--                         categories, products, product_notes,
--                         product_images; reads
--                         admin_users and audit_log. Cannot change admin_users
--                         (no privilege escalation from the API).
--   service_role/postgres server-side only; manage admin_users.
--   TRUNCATE, REFERENCES, TRIGGER, MAINTAIN are revoked from API roles: on
--   Project A the postgres default privileges grant them to anon and
--   authenticated, and TRUNCATE ignores RLS.
--
-- Data integrity
--   CHECK constraints mirror src/data/validate.ts: a public value can exist
--   only when its `confirmed_*` flag is true, and a published product needs a
--   confirmed name and category.
--
-- Product specs
--   material, gold_weight, diamond_weight and ring_size are the primary,
--   dedicated columns for those four specs. products.attributes (jsonb) holds
--   ONLY other specs (e.g. case size of a watch) and may not repeat any of the
--   four (constraint products_attributes_no_dedicated). The website's list
--   (Product.attributes in products.ts) = the four dedicated specs that are
--   set, in that order, followed by products.attributes.
--
-- Slug redirects
--   When a product's slug changes, the old slug is recorded automatically in
--   product_slug_redirects (trigger), so the old URL can 301 to the new one.
--   A slug that is live on a product can never also be a redirect, and a
--   redirect of one product can never be taken as another product's slug.
--
-- This file creates no data. Catalog rows come from
-- supabase/seed/catalog_seed.sql (generated from src/data, see
-- docs/supabase-catalog.md). It does not touch Auth, Storage or 0001's grants.
--
-- Not idempotent by design: CREATE TABLE fails if the tables exist, so a
-- second run stops before changing anything (the migration is one transaction).
-- Rollback: supabase/rollback/0002_catalog_schema.down.sql (DROPS ALL CATALOG DATA)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Schema for helper functions. Not exposed through the Data API.
-- ---------------------------------------------------------------------------
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.categories (
  id          text primary key
              check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug        text not null unique
              check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_th     text not null check (btrim(name_th) <> ''),
  name_en     text not null check (btrim(name_en) <> ''),
  status      text not null check (status in ('confirmed', 'pending')),
  sort_order  integer not null unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.categories is
  'Catalog categories. Source of truth before Phase 2: src/data/categories.ts.';

create table public.products (
  id                     text primary key
                         check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug                   text not null unique
                         check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status                 text not null default 'draft'
                         check (status in ('draft', 'published')),
  sort_order             integer not null unique,
  name                   text check (btrim(name) <> ''),
  name_en                text check (btrim(name_en) <> ''),
  category_id            text references public.categories (id)
                         on update cascade on delete restrict,
  product_type           text check (product_type in (
                           'ring', 'necklace', 'earrings', 'bracelet', 'pendant',
                           'set', 'watch', 'belt', 'other')),
  description            text,
  product_code           text,
  price                  numeric(14, 2) check (price >= 0),
  -- Additional specs only, as [{"label": text, "value": text}, ...]. The four
  -- dedicated spec columns below are the primary data and are never repeated here.
  attributes             jsonb not null default '[]'::jsonb
                         check (jsonb_typeof(attributes) = 'array'),
  -- A dedicated spec may be null (not set) but never blank: no value made only
  -- of whitespace of any kind (space, tab, newline, ...). Same rule (\s) as the
  -- label and value of an additional spec in products_attributes_shape.
  material               text check (material !~ '^\s*$'),
  gold_weight            text check (gold_weight !~ '^\s*$'),
  diamond_weight         text check (diamond_weight !~ '^\s*$'),
  ring_size              text check (ring_size !~ '^\s*$'),
  verification           text check (verification in (
                           'owner-confirmed', 'photo-needs-owner-confirmation')),
  confirmed_name         boolean not null default false,
  confirmed_category     boolean not null default false,
  confirmed_product_type boolean not null default false,
  confirmed_description  boolean not null default false,
  confirmed_product_code boolean not null default false,
  confirmed_price        boolean not null default false,
  confirmed_attributes   boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  -- Mirrors src/data/validate.ts: a value may exist only if confirmed.
  constraint products_name_confirmed
    check (name is null or confirmed_name),
  constraint products_name_en_confirmed
    check (name_en is null or confirmed_name),
  constraint products_category_confirmed
    check (category_id is null or confirmed_category),
  constraint products_product_type_confirmed
    check (product_type is null or confirmed_product_type),
  constraint products_description_confirmed
    check (description is null or confirmed_description),
  constraint products_product_code_confirmed
    check (product_code is null or confirmed_product_code),
  constraint products_price_confirmed
    check (price is null or confirmed_price),
  constraint products_attributes_confirmed
    check (jsonb_array_length(attributes) = 0 or confirmed_attributes),
  -- Every additional spec is an object with a text label and value that are
  -- not blank: whitespace of any kind (space, tab, newline, ...) counts as blank.
  constraint products_attributes_shape
    check (jsonb_array_length(attributes) = jsonb_array_length(jsonb_path_query_array(
      attributes,
      '$[*] ? (@.type() == "object" && @.label.type() == "string"
               && @.value.type() == "string"
               && !(@.label like_regex "^\\s*$") && !(@.value like_regex "^\\s*$"))'))),
  -- No duplicated data: the four dedicated specs (labels as shown on the
  -- website) live only in their own columns, never in attributes.
  constraint products_attributes_no_dedicated
    check (not jsonb_path_exists(attributes,
      '$[*] ? (@.label == "วัสดุ" || @.label == "น้ำหนักทอง"
               || @.label == "น้ำหนักเพชร" || @.label == "ไซซ์")')),
  constraint products_details_confirmed
    check (
      (material is null and gold_weight is null
       and diamond_weight is null and ring_size is null)
      or confirmed_attributes
    ),
  constraint products_unverified_photo_has_no_code
    check (verification is distinct from 'photo-needs-owner-confirmation'
           or product_code is null),
  constraint products_published_needs_name_and_category
    check (status <> 'published'
           or (name is not null and confirmed_name
               and category_id is not null and confirmed_category))
);
comment on table public.products is
  'One row per product. Source of truth before Phase 2: src/data/products.ts.';
comment on column public.products.sort_order is
  'Display order, same as the order of the products array in products.ts.';
comment on column public.products.attributes is
  'Additional specs only ([{label, value}]). Never material, gold_weight, '
  'diamond_weight or ring_size: those have their own columns.';
comment on column public.products.material is
  'Primary storage of the material spec (website label: วัสดุ).';
comment on column public.products.gold_weight is
  'Primary storage of the gold weight spec (website label: น้ำหนักทอง).';
comment on column public.products.diamond_weight is
  'Primary storage of the diamond weight spec (website label: น้ำหนักเพชร).';
comment on column public.products.ring_size is
  'Primary storage of the ring size spec (website label: ไซซ์).';
create index products_category_id_idx on public.products (category_id);

-- Internal working notes live in their own admin-only table, so that no
-- column-level grant is needed on products and a non-admin signed-in user
-- can never read them.
create table public.product_notes (
  product_id     text primary key references public.products (id)
                 on update cascade on delete cascade,
  internal_notes jsonb not null default '{}'::jsonb
                 check (jsonb_typeof(internal_notes) = 'object'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.product_notes is
  'Internal notes (InternalNotes in products.ts). Admin only; never public.';

create table public.product_images (
  id            bigint generated always as identity primary key,
  product_id    text not null references public.products (id)
                on update cascade on delete cascade,
  asset_id      text not null check (btrim(asset_id) <> ''),
  -- Owner photo group the file came from (catalog-manifest.json), or null
  -- for the six early intake photos that are not in the manifest.
  source_group  text,
  role          text check (role in ('main', 'detail')),
  sort_order    integer not null check (sort_order >= 0),
  is_public     boolean not null default true,
  hidden_reason text check (hidden_reason in (
                  'near-duplicate', 'exact-duplicate', 'photo-file-missing')),
  src           text not null check (src like '/images/%'),
  width         integer not null check (width > 0),
  height        integer not null check (height > 0),
  alt           text,
  card_src      text check (card_src like '/images/%'),
  card_width    integer check (card_width > 0),
  card_height   integer check (card_height > 0),
  thumb_src     text check (thumb_src like '/images/%'),
  thumb_width   integer check (thumb_width > 0),
  thumb_height  integer check (thumb_height > 0),
  focus         text,
  md5           text check (md5 ~ '^[0-9a-f]{32}$'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint product_images_asset_once unique (product_id, asset_id),
  constraint product_images_order_once unique (product_id, sort_order),
  constraint product_images_public_has_alt
    check (not is_public or (alt is not null and btrim(alt) <> '')),
  constraint product_images_hidden_has_reason
    check (is_public = (hidden_reason is null)),
  constraint product_images_card_complete
    check ((card_src is null) = (card_width is null)
           and (card_src is null) = (card_height is null)),
  constraint product_images_thumb_complete
    check ((thumb_src is null) = (thumb_width is null)
           and (thumb_src is null) = (thumb_height is null))
);
-- No separate index on (product_id, sort_order): the unique constraint
-- product_images_order_once already creates exactly that index, and it also
-- covers the product_id foreign key.
comment on table public.product_images is
  'Product photos in display order. is_public=false rows are kept for the record '
  '(near-duplicates, byte-identical copies and photos whose files are not '
  'uploaded) and never shown.';

-- Old product URLs. /products/<old_slug> must 301 to the product's current
-- slug. Rows are added automatically when products.slug changes (trigger
-- record_old_slug below); admins can also add or remove rows. Empty after the
-- Phase 2 seed: no slug has changed yet.
create table public.product_slug_redirects (
  old_slug   text primary key
             check (old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  product_id text not null references public.products (id)
             on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_slug_redirects_product_idx
  on public.product_slug_redirects (product_id);
comment on table public.product_slug_redirects is
  'Old product slugs that redirect (301) to the product''s current slug. '
  'An old slug is never reused as a live slug of another product.';

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'admin' check (role in ('owner', 'admin')),
  note       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.admin_users is
  'Catalog admins. Managed only with service_role or SQL by the owner; '
  'the Data API cannot insert, update or delete rows here.';

create table public.audit_log (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id    uuid,
  actor_role  text not null,
  context     text,
  table_name  text not null,
  record_id   text,
  action      text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data    jsonb,
  new_data    jsonb
);
create index audit_log_table_record_idx
  on public.audit_log (table_name, record_id, occurred_at);
comment on table public.audit_log is
  'Append-only change history of categories, products, product_notes, '
  'product_images, product_slug_redirects and admin_users, written by triggers.';

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- True only for a user listed in admin_users whose session passed MFA (aal2).
-- SECURITY DEFINER so policies can read admin_users without exposing it.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select coalesce(
    (select auth.jwt() ->> 'aal') = 'aal2'
    and exists (
      select 1
        from public.admin_users a
       where a.user_id = (select auth.uid())
    ),
    false
  );
$fn$;
comment on function private.is_admin() is
  'True when the caller is in public.admin_users and the JWT has aal = aal2 (MFA).';

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  new.updated_at := now();
  return new;
end
$fn$;

-- Writes one audit_log row per changed row. SECURITY DEFINER because no API
-- role may insert into audit_log directly.
create function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  old_row jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  new_row jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  rec_id  text  := coalesce(new_row, old_row) ->> tg_argv[0];
begin
  if tg_op = 'UPDATE' and old_row = new_row then
    return null;
  end if;

  insert into public.audit_log
    (actor_id, actor_role, context, table_name, record_id, action, old_data, new_data)
  values (
    auth.uid(),
    coalesce(nullif(auth.jwt() ->> 'role', ''), session_user::text),
    nullif(current_setting('kairichy.audit_context', true), ''),
    tg_table_name,
    rec_id,
    tg_op,
    old_row,
    new_row
  );
  return null;
end
$fn$;

create function private.audit_log_is_append_only()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception 'audit_log is append-only: % is not allowed', tg_op
    using errcode = 'insufficient_privilege';
end
$fn$;

-- Slug redirects. The three trigger functions are SECURITY DEFINER so that
-- their checks see every row whatever the caller's RLS visibility; they only
-- run as triggers on tables the caller was already allowed to write, live in
-- the non-API schema private, and nobody gets EXECUTE on them.

-- A new or changed product slug may not be an old URL of ANOTHER product.
create function private.guard_product_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  owner_id text;
begin
  select r.product_id into owner_id
    from public.product_slug_redirects r
   where r.old_slug = new.slug;
  if owner_id is not null and owner_id <> new.id then
    raise exception 'slug "%" is an old URL of product % and cannot be reused', new.slug, owner_id
      using errcode = 'unique_violation';
  end if;
  return new;
end
$fn$;

-- After a slug change: keep the old slug as a redirect to this product. If the
-- product moved back to one of its own old slugs, that URL is live again and
-- its redirect row is removed.
create function private.record_old_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  delete from public.product_slug_redirects
   where old_slug = new.slug and product_id = new.id;
  insert into public.product_slug_redirects (old_slug, product_id)
  values (old.slug, new.id);
  return null;
end
$fn$;

-- A redirect may never shadow a slug that is live on a product.
create function private.guard_redirect_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if exists (select 1 from public.products p where p.slug = new.old_slug) then
    raise exception 'old_slug "%" is the live slug of a product; a live URL cannot be a redirect', new.old_slug
      using errcode = 'unique_violation';
  end if;
  return new;
end
$fn$;

revoke all on function private.is_admin() from public;
revoke all on function private.set_updated_at() from public;
revoke all on function private.audit_row_change() from public;
revoke all on function private.audit_log_is_append_only() from public;
revoke all on function private.guard_product_slug() from public;
revoke all on function private.record_old_slug() from public;
revoke all on function private.guard_redirect_slug() from public;
grant execute on function private.is_admin() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create trigger set_updated_at before update on public.categories
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.product_notes
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.product_images
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.admin_users
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.product_slug_redirects
  for each row execute function private.set_updated_at();

create trigger guard_product_slug before insert or update of slug on public.products
  for each row execute function private.guard_product_slug();
create trigger record_old_slug after update of slug on public.products
  for each row when (old.slug is distinct from new.slug)
  execute function private.record_old_slug();
create trigger guard_redirect_slug before insert or update on public.product_slug_redirects
  for each row execute function private.guard_redirect_slug();

create trigger audit_row_change after insert or update or delete on public.categories
  for each row execute function private.audit_row_change('id');
create trigger audit_row_change after insert or update or delete on public.products
  for each row execute function private.audit_row_change('id');
create trigger audit_row_change after insert or update or delete on public.product_notes
  for each row execute function private.audit_row_change('product_id');
create trigger audit_row_change after insert or update or delete on public.product_images
  for each row execute function private.audit_row_change('id');
create trigger audit_row_change after insert or update or delete on public.admin_users
  for each row execute function private.audit_row_change('user_id');
create trigger audit_row_change after insert or update or delete on public.product_slug_redirects
  for each row execute function private.audit_row_change('old_slug');

create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function private.audit_log_is_append_only();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function private.audit_log_is_append_only();

-- ---------------------------------------------------------------------------
-- Privileges. Start from nothing for the API roles, then grant exactly.
-- ---------------------------------------------------------------------------
revoke all on public.categories, public.products, public.product_notes,
  public.product_images, public.product_slug_redirects, public.admin_users,
  public.audit_log
  from public, anon, authenticated;
revoke all on sequence public.product_images_id_seq, public.audit_log_id_seq
  from public, anon, authenticated;

-- Reads: RLS decides which rows each role sees.
grant select on public.categories, public.products, public.product_images,
  public.product_slug_redirects
  to anon, authenticated;
grant select on public.product_notes, public.admin_users, public.audit_log
  to authenticated;

-- Writes: only through the admin policies below.
grant insert, update, delete on public.categories, public.products,
  public.product_notes, public.product_images, public.product_slug_redirects
  to authenticated;
grant usage on sequence public.product_images_id_seq to authenticated;

grant all on public.categories, public.products, public.product_notes,
  public.product_images, public.product_slug_redirects, public.admin_users
  to service_role;
grant usage on sequence public.product_images_id_seq to service_role;
-- service_role may read the audit log but not forge or edit entries.
grant select on public.audit_log to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_notes  enable row level security;
alter table public.product_images enable row level security;
alter table public.product_slug_redirects enable row level security;
alter table public.admin_users    enable row level security;
alter table public.audit_log      enable row level security;

-- categories: everyone reads; admins write.
create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);
create policy categories_admin_insert on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories
  for delete to authenticated using ((select private.is_admin()));

-- products: public reads published only; admins read and write all.
-- One SELECT policy per role: anon gets the public rule; authenticated gets
-- the public rule OR admin in a single policy (same rows as two policies,
-- without overlapping permissive policies).
create policy products_public_read on public.products
  for select to anon using (status = 'published');
create policy products_authenticated_read on public.products
  for select to authenticated
  using (status = 'published' or (select private.is_admin()));
create policy products_admin_insert on public.products
  for insert to authenticated with check ((select private.is_admin()));
create policy products_admin_update on public.products
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy products_admin_delete on public.products
  for delete to authenticated using ((select private.is_admin()));

-- product_notes: admins only.
create policy product_notes_admin_read on public.product_notes
  for select to authenticated using ((select private.is_admin()));
create policy product_notes_admin_insert on public.product_notes
  for insert to authenticated with check ((select private.is_admin()));
create policy product_notes_admin_update on public.product_notes
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy product_notes_admin_delete on public.product_notes
  for delete to authenticated using ((select private.is_admin()));

-- product_images: public reads public photos of published products; admins
-- read all. One SELECT policy per role, as for products.
create policy product_images_public_read on public.product_images
  for select to anon
  using (
    is_public
    and exists (
      select 1 from public.products p
       where p.id = product_images.product_id and p.status = 'published'
    )
  );
create policy product_images_authenticated_read on public.product_images
  for select to authenticated
  using (
    (is_public
     and exists (
       select 1 from public.products p
        where p.id = product_images.product_id and p.status = 'published'
     ))
    or (select private.is_admin())
  );
create policy product_images_admin_insert on public.product_images
  for insert to authenticated with check ((select private.is_admin()));
create policy product_images_admin_update on public.product_images
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy product_images_admin_delete on public.product_images
  for delete to authenticated using ((select private.is_admin()));

-- product_slug_redirects: public reads redirects of published products (the
-- website needs them to answer old URLs); admins read and write all.
create policy product_slug_redirects_public_read on public.product_slug_redirects
  for select to anon
  using (
    exists (
      select 1 from public.products p
       where p.id = product_slug_redirects.product_id and p.status = 'published'
    )
  );
create policy product_slug_redirects_authenticated_read on public.product_slug_redirects
  for select to authenticated
  using (
    exists (
      select 1 from public.products p
       where p.id = product_slug_redirects.product_id and p.status = 'published'
    )
    or (select private.is_admin())
  );
create policy product_slug_redirects_admin_insert on public.product_slug_redirects
  for insert to authenticated with check ((select private.is_admin()));
create policy product_slug_redirects_admin_update on public.product_slug_redirects
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy product_slug_redirects_admin_delete on public.product_slug_redirects
  for delete to authenticated using ((select private.is_admin()));

-- admin_users: admins read; nobody writes through the API.
create policy admin_users_admin_read on public.admin_users
  for select to authenticated using ((select private.is_admin()));

-- audit_log: admins read; rows come only from the audit trigger.
create policy audit_log_admin_read on public.audit_log
  for select to authenticated using ((select private.is_admin()));
