-- ============================================================================
-- export-catalog.sql: read-only export of the Phase 2 catalog tables as one
-- JSON document, for supabase/scripts/compare-catalog.mjs.
--
--   psql -qAt -f supabase/scripts/export-catalog.sql > /tmp/catalog-db.json
--
-- Runs in a READ ONLY transaction and changes nothing. Timestamps and the
-- product_images identity column are left out: they are not source data.
-- ============================================================================
begin transaction read only;

select json_build_object(
  'categories', coalesce((
    select json_agg(json_build_object(
      'id', c.id, 'slug', c.slug, 'name_th', c.name_th, 'name_en', c.name_en,
      'status', c.status, 'sort_order', c.sort_order) order by c.sort_order)
    from public.categories c), '[]'::json),
  'products', coalesce((
    select json_agg(json_build_object(
      'id', p.id, 'slug', p.slug, 'status', p.status, 'sort_order', p.sort_order,
      'name', p.name, 'name_en', p.name_en, 'category_id', p.category_id,
      'product_type', p.product_type, 'description', p.description,
      'product_code', p.product_code, 'price', p.price, 'attributes', p.attributes,
      'material', p.material, 'gold_weight', p.gold_weight,
      'diamond_weight', p.diamond_weight, 'ring_size', p.ring_size,
      'verification', p.verification,
      'confirmed_name', p.confirmed_name, 'confirmed_category', p.confirmed_category,
      'confirmed_product_type', p.confirmed_product_type,
      'confirmed_description', p.confirmed_description,
      'confirmed_product_code', p.confirmed_product_code,
      'confirmed_price', p.confirmed_price,
      'confirmed_attributes', p.confirmed_attributes) order by p.sort_order)
    from public.products p), '[]'::json),
  'product_notes', coalesce((
    select json_agg(json_build_object(
      'product_id', n.product_id, 'internal_notes', n.internal_notes)
      order by n.product_id)
    from public.product_notes n), '[]'::json),
  'product_images', coalesce((
    select json_agg(json_build_object(
      'product_id', i.product_id, 'asset_id', i.asset_id,
      'source_group', i.source_group, 'role', i.role, 'sort_order', i.sort_order,
      'is_public', i.is_public, 'hidden_reason', i.hidden_reason, 'src', i.src,
      'width', i.width, 'height', i.height, 'alt', i.alt,
      'card_src', i.card_src, 'card_width', i.card_width, 'card_height', i.card_height,
      'thumb_src', i.thumb_src, 'thumb_width', i.thumb_width,
      'thumb_height', i.thumb_height, 'focus', i.focus, 'md5', i.md5)
      order by i.product_id, i.sort_order)
    from public.product_images i), '[]'::json),
  'product_slug_redirects', coalesce((
    select json_agg(json_build_object(
      'old_slug', r.old_slug, 'product_id', r.product_id) order by r.old_slug)
    from public.product_slug_redirects r), '[]'::json)
);

rollback;
