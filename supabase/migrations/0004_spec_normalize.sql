-- ============================================================================
-- 0004_spec_normalize.sql  (W2)
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval, as ONE
--          transaction (the guard at the end must be able to undo everything).
--          Tested only against a local Postgres 17 container
--          (supabase/tests/0002_catalog_schema.test.sh, section 7d).
--
-- Why: the 0002 CHECKs on specs miss text that LOOKS blank or LOOKS like a
-- dedicated spec label but is not byte-equal to it: NBSP or zero-width spaces,
-- leading/trailing spaces, "ไซส์" vs "ไซซ์", English labels, duplicate labels,
-- extra keys. This migration cleans spec text before it is saved and refuses
-- what is still wrong after cleaning.
--
-- What it adds (all in schema private, no API role can call them)
--   private.spec_clean(text)  stored form of a spec text:
--       1. Unicode NFC (NOT NFKC: NFKC would rewrite Thai sara am "ำ")
--       2. remove invisible ZWSP U+200B, WORD JOINER U+2060, BOM U+FEFF
--          (ZWNJ U+200C and ZWJ U+200D are KEPT: they carry meaning in emoji
--          and some scripts)
--       3. every other kind of space (tab, newline, NBSP, U+2000-U+200A,
--          U+3000, ...) becomes a plain space, runs of spaces become one,
--          and spaces at both ends are removed
--       Thai letters, tone marks and all other characters are kept as typed.
--   private.spec_key(text)    match key, used only to compare labels, never
--       stored: spec_clean, then nikhahit + sara aa ("ํา") read as sara am
--       ("ำ"), spaces removed, lower case.
--   private.normalized_specs(...)  cleans the four dedicated spec columns and
--       products.attributes and raises check_violation when, after cleaning:
--         products_spec_blank          a text is empty (or only ZWNJ/ZWJ)
--         products_spec_too_long       a label > 40 or a value > 120
--                                      characters (code points); the four
--                                      columns count as values
--         products_attributes_too_many more than 20 additional specs
--         products_attributes_item_shape  an item is not exactly
--                                      {"label": text, "value": text}
--         products_attributes_dedicated_label  a label is a dedicated spec
--                                      label or one of its synonyms
--         products_attributes_duplicate_label  two labels have the same key
--   private.normalize_product_specs()  BEFORE INSERT / UPDATE OF those five
--       columns trigger on public.products that applies normalized_specs.
--       Because it is BEFORE, audit_log (AFTER trigger) records the cleaned
--       values.
--
-- Not changed: existing data (no UPDATE; the guard at the end aborts the
-- migration if any existing row would be changed or refused), tables,
-- columns, existing CHECK constraints, RLS policies, grants on tables,
-- auth schema, other triggers. The website reads src/data, not the database.
-- Triggers run their function without any EXECUTE privilege of the caller,
-- so no grant is added; EXECUTE is revoked from PUBLIC on all four functions.
--
-- Dedicated labels must match dedicatedSpecs in
-- supabase/scripts/lib/catalog-source.mjs (checked by the test).
--
-- Rollback: supabase/rollback/0004_spec_normalize.down.sql
-- (run it before the 0002 rollback: 0002's rollback drops schema private
-- with RESTRICT).
-- ============================================================================

create function private.spec_clean(t text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $fn$
  select pg_catalog.btrim(
    pg_catalog.regexp_replace(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(
          pg_catalog.normalize(t, 'NFC'),
          '[​⁠﻿]', '', 'g'),
        '[\t\n\r\f\v \u0085   -     　]', ' ', 'g'),
      ' {2,}', ' ', 'g'),
    ' ')
$fn$;

create function private.spec_key(t text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $fn$
  select pg_catalog.lower(
    pg_catalog.replace(
      pg_catalog.replace(private.spec_clean(t), U&'\0E4D\0E32', U&'\0E33'),
      ' ', ''))
$fn$;

-- Returns {"material", "gold_weight", "diamond_weight", "ring_size",
-- "attributes"} cleaned, or raises check_violation. A non-array attributes is
-- returned as is: the 0002 CHECK on that column refuses it.
create function private.normalized_specs(
  p_material text, p_gold_weight text, p_diamond_weight text, p_ring_size text,
  p_attributes jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $fn$
declare
  -- dedicatedSpecs labels (catalog-source.mjs), then their synonyms.
  blocked constant text[] := array[
    'วัสดุ', 'น้ำหนักทอง', 'น้ำหนักเพชร', 'ไซซ์',
    'ไซส์', 'ขนาดแหวน', 'size', 'ring size',
    'วัสดุทำ', 'material',
    'น้ำหนักทองคำ', 'gold weight',
    'น้ำหนักเพชร (กะรัต)', 'diamond weight'];
  blocked_keys text[];
  cols text[] := array[p_material, p_gold_weight, p_diamond_weight, p_ring_size];
  col_names constant text[] := array['material', 'gold_weight', 'diamond_weight', 'ring_size'];
  item jsonb;
  pos bigint;
  lbl text;
  val text;
  k text;
  seen text[] := '{}';
  attrs jsonb := '[]'::jsonb;
begin
  select pg_catalog.array_agg(private.spec_key(b)) into blocked_keys
    from pg_catalog.unnest(blocked) b;

  for i in 1..4 loop
    if cols[i] is not null then
      cols[i] := private.spec_clean(cols[i]);
      if cols[i] ~ '^[‌‍]*$' then
        raise exception using errcode = 'check_violation',
          constraint = 'products_spec_blank',
          message = pg_catalog.format('products_spec_blank: %s is blank after cleaning', col_names[i]);
      end if;
      if pg_catalog.char_length(cols[i]) > 120 then
        raise exception using errcode = 'check_violation',
          constraint = 'products_spec_too_long',
          message = pg_catalog.format('products_spec_too_long: %s is longer than 120 characters', col_names[i]);
      end if;
    end if;
  end loop;

  if p_attributes is null or pg_catalog.jsonb_typeof(p_attributes) <> 'array' then
    attrs := p_attributes;
  else
    if pg_catalog.jsonb_array_length(p_attributes) > 20 then
      raise exception using errcode = 'check_violation',
        constraint = 'products_attributes_too_many',
        message = 'products_attributes_too_many: more than 20 additional specs';
    end if;
    for item, pos in
      select e, n from pg_catalog.jsonb_array_elements(p_attributes) with ordinality as a(e, n) order by n
    loop
      if pg_catalog.jsonb_typeof(item) <> 'object'
         or (select pg_catalog.array_agg(x order by x) from pg_catalog.jsonb_object_keys(item) x)
            is distinct from array['label', 'value']
         or pg_catalog.jsonb_typeof(item -> 'label') <> 'string'
         or pg_catalog.jsonb_typeof(item -> 'value') <> 'string' then
        raise exception using errcode = 'check_violation',
          constraint = 'products_attributes_item_shape',
          message = pg_catalog.format(
            'products_attributes_item_shape: spec %s must be exactly {"label": text, "value": text}', pos);
      end if;
      lbl := private.spec_clean(item ->> 'label');
      val := private.spec_clean(item ->> 'value');
      if lbl ~ '^[‌‍]*$' or val ~ '^[‌‍]*$' then
        raise exception using errcode = 'check_violation',
          constraint = 'products_spec_blank',
          message = pg_catalog.format('products_spec_blank: spec %s has a blank label or value after cleaning', pos);
      end if;
      if pg_catalog.char_length(lbl) > 40 or pg_catalog.char_length(val) > 120 then
        raise exception using errcode = 'check_violation',
          constraint = 'products_spec_too_long',
          message = pg_catalog.format(
            'products_spec_too_long: spec %s label is longer than 40 or value longer than 120 characters', pos);
      end if;
      k := private.spec_key(lbl);
      if k = any (blocked_keys) then
        raise exception using errcode = 'check_violation',
          constraint = 'products_attributes_dedicated_label',
          message = pg_catalog.format(
            'products_attributes_dedicated_label: spec %s label "%s" is a dedicated spec; use its own column', pos, lbl);
      end if;
      if k = any (seen) then
        raise exception using errcode = 'check_violation',
          constraint = 'products_attributes_duplicate_label',
          message = pg_catalog.format('products_attributes_duplicate_label: spec %s label "%s" is already used', pos, lbl);
      end if;
      seen := seen || k;
      attrs := attrs || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('label', lbl, 'value', val));
    end loop;
  end if;

  return pg_catalog.jsonb_build_object(
    'material', cols[1], 'gold_weight', cols[2], 'diamond_weight', cols[3],
    'ring_size', cols[4], 'attributes', attrs);
end
$fn$;

-- SECURITY DEFINER like the other 0002 trigger functions, so it never depends
-- on the caller's privileges on schema private.
create function private.normalize_product_specs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  r jsonb := private.normalized_specs(
    new.material, new.gold_weight, new.diamond_weight, new.ring_size, new.attributes);
begin
  new.material       := r ->> 'material';
  new.gold_weight    := r ->> 'gold_weight';
  new.diamond_weight := r ->> 'diamond_weight';
  new.ring_size      := r ->> 'ring_size';
  new.attributes     := r -> 'attributes';
  return new;
end
$fn$;

revoke all on function private.spec_clean(text) from public;
revoke all on function private.spec_key(text) from public;
revoke all on function private.normalized_specs(text, text, text, text, jsonb) from public;
revoke all on function private.normalize_product_specs() from public;

create trigger normalize_specs
  before insert or update of material, gold_weight, diamond_weight, ring_size, attributes
  on public.products
  for each row execute function private.normalize_product_specs();

-- Guard: existing data must already be clean. Nothing above changes a row; if
-- any existing product would be cleaned differently or refused, stop here and
-- undo the whole migration.
do $guard$
declare
  p record;
  r jsonb;
begin
  for p in select id, material, gold_weight, diamond_weight, ring_size, attributes
             from public.products order by id
  loop
    begin
      r := private.normalized_specs(p.material, p.gold_weight, p.diamond_weight, p.ring_size, p.attributes);
    exception when check_violation then
      raise exception '0004 aborted: existing product % breaks a spec rule: %', p.id, sqlerrm;
    end;
    if r is distinct from pg_catalog.jsonb_build_object(
         'material', p.material, 'gold_weight', p.gold_weight,
         'diamond_weight', p.diamond_weight, 'ring_size', p.ring_size,
         'attributes', p.attributes) then
      raise exception '0004 aborted: existing product % would be changed by cleaning', p.id;
    end if;
  end loop;
end
$guard$;
