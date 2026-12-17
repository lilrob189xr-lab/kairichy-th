-- ============================================================================
-- 0007_english_catalog_text.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  APPLIED on Project A on 2026-12-18 with owner approval, with
--          execute_sql as ONE transaction (never apply_migration). Before and
--          after fingerprints matched (rows, data md5, ACL, policies, auth).
--          The migration history table was not written for 0007.
--
-- Why: the English product pages (/en/products/[slug]) can show only the
-- product name and two translated spec rows, because the database holds the
-- description, the additional specs and the photo captions in Thai only.
-- These columns let the owner store approved English text, entered later in
-- the Admin editor. All are empty (null / []) after this migration, so no
-- page changes until English text is entered and confirmed.
--
--   products.description_en          text, null
--   products.attributes_en           jsonb array, default []
--                                    additional specs [{"label","value"}] in
--                                    English (same shape rule as attributes)
--   products.confirmed_description_en  boolean, default false
--   products.confirmed_attributes_en   boolean, default false
--   product_images.alt_en            text, null
--
-- Confirmed rule, same as the Thai side: a value may exist only if the owner
-- confirmed it (description_en needs confirmed_description_en, a non-empty
-- attributes_en needs confirmed_attributes_en). English text has its own
-- flags, so confirming the Thai text never confirms the English text.
-- alt_en has no flag, like alt.
--
-- Not changed: existing columns and rows, RLS, policies, grants (the 0002
-- table-level grants already cover new columns), triggers (the audit and
-- updated_at triggers are generic), functions, auth. Adds no rows and
-- changes no data.
--
-- Independent of 0006 (not applied on Project A at the time of writing).
-- Not safe to run twice (add column); roll back first.
-- Rollback: supabase/rollback/0007_english_catalog_text.down.sql
-- ============================================================================

begin;

alter table public.products
  add column description_en           text,
  add column attributes_en            jsonb not null default '[]'::jsonb,
  add column confirmed_description_en boolean not null default false,
  add column confirmed_attributes_en  boolean not null default false;

alter table public.product_images
  add column alt_en text;

alter table public.products
  add constraint products_description_en_not_blank
    check (description_en !~ '^\s*$'),
  add constraint products_description_en_confirmed
    check (description_en is null or confirmed_description_en),
  add constraint products_attributes_en_is_array
    check (jsonb_typeof(attributes_en) = 'array'),
  add constraint products_attributes_en_confirmed
    check (case when jsonb_typeof(attributes_en) = 'array'
                then jsonb_array_length(attributes_en) = 0 or confirmed_attributes_en
                else true end),  -- a non-array is refused by ..._is_array
  -- Every English spec is an object with a text label and value that are not
  -- blank (whitespace of any kind counts as blank), same rule as attributes.
  add constraint products_attributes_en_shape
    check (case when jsonb_typeof(attributes_en) = 'array'
                then jsonb_array_length(attributes_en) = jsonb_array_length(jsonb_path_query_array(
                  attributes_en,
                  '$[*] ? (@.type() == "object" && @.label.type() == "string"
                           && @.value.type() == "string"
                           && !(@.label like_regex "^\\s*$") && !(@.value like_regex "^\\s*$"))'))
                else true end);

alter table public.product_images
  add constraint product_images_alt_en_not_blank
    check (alt_en !~ '^\s*$');

comment on column public.products.description_en is
  'English description. Only with confirmed_description_en. Empty until the owner enters and confirms it.';
comment on column public.products.attributes_en is
  'English additional specs ([{label, value}]), parallel to attributes. Only with confirmed_attributes_en.';
comment on column public.products.confirmed_description_en is
  'Owner confirmed the English description.';
comment on column public.products.confirmed_attributes_en is
  'Owner confirmed the English additional specs.';
comment on column public.product_images.alt_en is
  'English alt text of the photo. Null = the English page falls back to its own text.';

commit;
