-- ============================================================================
-- 0006_luxury_priority.sql
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt, Tokyo) ONLY.
-- Status:  PREPARED, NOT APPLIED. Run it only with owner approval, as ONE
--          transaction (it is wrapped in begin/commit below).
--
-- Why: the Collection page (/products) lists products by priority instead of
-- A-Z: 1 Luxury Brand, 2 Diamond, 3 Gold, 4 everything else. Two columns let
-- the owner control that from the Admin editor:
--
--   products.luxury_brand   boolean, default false, not null
--                           true = the product is in the Luxury Brand group
--                           (tier 1).
--   products.featured_rank  integer, null, >= 1
--                           Order inside its tier: a smaller number is shown
--                           first, null = not ranked (listed after the ranked
--                           ones, in the existing sort_order).
--
-- Not changed: sort_order (still the final tie-break), tables, other columns,
-- RLS, policies, grants (the 0002 table-level SELECT/UPDATE grants already
-- cover new columns), triggers, auth. Adds no rows and changes no data.
--
-- The website does not need this migration to run: until it exists the site
-- reads the products without these two columns and uses a built-in list of
-- tier-1 product ids (src/lib/catalog-priority.ts). Once it exists, the
-- database values are the only source: a product with luxury_brand = false is
-- NOT in tier 1, so set the flags (Admin editor, or the optional block below)
-- right after running this.
--
-- Not safe to run twice (add column); roll back first.
-- Rollback: supabase/rollback/0006_luxury_priority.down.sql
-- ============================================================================

begin;

alter table public.products
  add column luxury_brand  boolean not null default false,
  add column featured_rank integer;

alter table public.products
  add constraint products_featured_rank_check
  check (featured_rank is null or featured_rank >= 1);

comment on column public.products.luxury_brand is
  'true = product belongs to the Luxury Brand group, shown first on the Collection page (tier 1).';
comment on column public.products.featured_rank is
  'Order inside its tier on the Collection page: smaller first, null = not ranked (then sort_order).';

commit;

-- ----------------------------------------------------------------------------
-- OPTIONAL, NOT RUN BY THIS FILE: mark the 11 tier-1 products the owner
-- approved on 2026-12-14 (Cartier, Bvlgari, Chanel, Van Cleef & Arpels,
-- Tiffany & Co., Rolex, Piaget). Matches by id; ids that do not exist in the
-- database are simply not touched. Run it only after the owner has checked the
-- list, in its own transaction. featured_rank sets their order (1 = first).
--
-- begin;
-- update public.products p
--    set luxury_brand = true, featured_rank = v.rank
--   from (values
--     ('kr-001',    1),  -- Rolex Oyster Perpetual 41
--     ('kr-v2-014', 2),  -- Chanel J12 White Ceramic Watch
--     ('kr-v2-001', 3),  -- Cartier Fine Jewelry
--     ('kr-002',    4),  -- Cartier LOVE Ring
--     ('kr-v2-009', 5),  -- Van Cleef Fine Jewelry Set
--     ('kr-v2-010', 6),  -- Tiffany T Rose Gold Bangle
--     ('kr-v2-004', 7),  -- Bvlgari Circular Diamond Earrings
--     ('kr-v2-005', 8),  -- Bvlgari Rose Gold Band Ring
--     ('kr-v2-013', 9),  -- Bvlgari Black Ceramic Ring
--     ('kr-v2-011', 10), -- Chanel Diamond Earrings
--     ('kr-005',    11)  -- Rosendorff Piaget Diamond Band Ring
--   ) as v(id, rank)
--  where p.id = v.id;
-- commit;
