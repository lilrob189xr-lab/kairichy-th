#!/usr/bin/env node
// Generates supabase/seed/catalog_seed.sql from src/data (the website's catalog).
//
//   node supabase/scripts/build-catalog-seed.mjs           write the seed file
//   node supabase/scripts/build-catalog-seed.mjs --check   fail if the committed seed is stale
//
// The seed is generated, never edited by hand: every value comes from the
// compiled products.ts / categories.ts / catalog-manifest.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildExpected, columns, jsonColumns, loadSource, repoRoot } from "./lib/catalog-source.mjs";

const target = join(repoRoot, "supabase/seed/catalog_seed.sql");

const lit = (v, col) => {
  if (v === null || v === undefined) return "null";
  if (jsonColumns.has(col)) return `${quote(JSON.stringify(v))}::jsonb`;
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error(`bad number in ${col}`);
    return String(v);
  }
  if (typeof v === "string") return quote(v);
  throw new Error(`unsupported value in ${col}: ${typeof v}`);
};
function quote(s) {
  if (s.includes("\0")) throw new Error("NUL byte in text");
  return `'${s.replaceAll("'", "''")}'`;
}

function insert(table, rows) {
  const cols = columns[table];
  const values = rows.map((r) => `  (${cols.map((c) => lit(r[c], c)).join(", ")})`);
  return `insert into public.${table}\n  (${cols.join(", ")})\nvalues\n${values.join(",\n")};\n`;
}

const { rows, notImported } = buildExpected(loadSource());
const published = rows.products.filter((p) => p.status === "published").length;
const publicImages = rows.product_images.filter((i) => i.is_public).length;

const sql = `-- ============================================================================
-- catalog_seed.sql: GENERATED FILE, DO NOT EDIT BY HAND.
-- Regenerate: node supabase/scripts/build-catalog-seed.mjs
-- Source:     src/data/products.ts, src/data/categories.ts,
--             src/data/catalog-manifest.json (compiled exactly as the website
--             builds them, after every owner rule in products.ts has run)
--
-- Target:  Supabase Project A (waaspffxykxvoxgdmplt) ONLY, after migration
--          0002_catalog_schema.sql.
-- Status:  APPLIED ONCE to Project A (Phase 2 step 2). Since Phase 3a
--          the database is the source of truth for products and the
--          Admin UI edits it; this file is only the initial baseline (and the
--          Docker test fixture). Never run it against Project A again.
--
-- Contents: ${rows.categories.length} categories, ${rows.products.length} products (${published} published, ${rows.products.length - published} draft),
--           ${rows.product_notes.length} product_notes rows, ${rows.product_images.length} product_images rows (${publicImages} public, ${rows.product_images.length - publicImages} hidden).
--           product_slug_redirects stays empty (no slug has changed yet).
-- Specs:    material, gold_weight, diamond_weight, ring_size go to their own
--           columns; products.attributes holds only the other specs.
-- Not imported (not products on the website): ${notImported.map((g) => `${g.id} (${g.status})`).join(", ")}
--
-- Run it as one psql script (psql -f), NOT with --single-transaction: it opens
-- and commits its own transaction. It refuses to run if any catalog table
-- already has rows, so it can never mix with existing data. Every row is
-- recorded in audit_log with context 'phase2-seed'.
-- Verify afterwards: supabase/scripts/compare-catalog.mjs
-- ============================================================================

begin;

do $guard$
begin
  if exists (select 1 from public.categories)
     or exists (select 1 from public.products)
     or exists (select 1 from public.product_notes)
     or exists (select 1 from public.product_images)
     or exists (select 1 from public.product_slug_redirects) then
    raise exception 'catalog_seed: catalog tables are not empty. Nothing was changed.';
  end if;
end
$guard$;

select set_config('kairichy.audit_context', 'phase2-seed', true);

${insert("categories", rows.categories)}
${insert("products", rows.products)}
${insert("product_notes", rows.product_notes)}
${insert("product_images", rows.product_images)}
commit;
`;

if (process.argv.includes("--check")) {
  let current = "";
  try { current = readFileSync(target, "utf8"); } catch { /* missing counts as stale */ }
  if (current !== sql) {
    console.error("supabase/seed/catalog_seed.sql is out of date with src/data. Run: node supabase/scripts/build-catalog-seed.mjs");
    process.exit(1);
  }
  console.log("catalog_seed.sql matches src/data.");
} else {
  writeFileSync(target, sql);
  console.log(`wrote ${target}: ${rows.products.length} products (${published} published), ${rows.product_images.length} images (${publicImages} public)`);
}
