#!/usr/bin/env node
// Proves that the catalog in the database is exactly the website's catalog.
//
// SOURCE OF TRUTH (Phase 3a): Project A is the source of truth for products;
// src/data is only the Phase 2 baseline (seed, Docker fixture, draft preview).
// After an admin edits a product in the Admin UI, a difference here is EXPECTED
// and means "the database moved on from the baseline". Never "fix" Production
// from src/data or the seed because of it (the seed also refuses to run on a
// non-empty catalog).
//
//   psql -qAt -f supabase/scripts/export-catalog.sql > catalog-db.json
//   node supabase/scripts/compare-catalog.mjs catalog-db.json
//
// Exit code 0 only when every check passes. Three independent checks:
//   1. Rows: every table row equals the row expected from src/data, field by
//      field; nothing missing, nothing extra.
//   2. Rebuild: the Product objects and categories are rebuilt from the
//      database alone (the way a future website integration would read them;
//      Product.attributes = the dedicated spec columns + products.attributes)
//      and deep-compared with the compiled src/data objects, photos included,
//      in order. This does not reuse the seed-building logic.
//   3. Photos: every manifest photo of every imported group is stored exactly
//      once, under the right product; no photo of a group that is not a
//      website product is stored; every public photo file exists in public/.
//   4. Merges: for every product that absorbed another photo group
//      (internal.mergedGroups, e.g. KR-V2-008 into kr-008), the merge history
//      is stored, the merged group has no product row of its own, and none of
//      its photos is public (so a merge can never add a photo to the gallery).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildExpected, columns, loadSource, repoRoot } from "./lib/catalog-source.mjs";

const file = process.argv[2];
if (!file) {
  console.error("usage: compare-catalog.mjs <export-catalog.json>");
  process.exit(2);
}
const db = JSON.parse(readFileSync(file, "utf8"));
const source = loadSource();
const { rows: expected, notImported } = buildExpected(source);

const problems = [];
const canon = (v) => JSON.stringify(v, (_k, x) =>
  x && typeof x === "object" && !Array.isArray(x)
    ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x);

// ---- 1. Rows -----------------------------------------------------------------
const keys = {
  categories: (r) => r.id,
  products: (r) => r.id,
  product_notes: (r) => r.product_id,
  product_images: (r) => `${r.product_id}/${r.asset_id}`,
  product_slug_redirects: (r) => r.old_slug,
};
for (const table of Object.keys(columns)) {
  const want = new Map(expected[table].map((r) => [keys[table](r), r]));
  const have = new Map();
  for (const r of db[table] ?? []) {
    const k = keys[table](r);
    if (have.has(k)) problems.push(`${table} ${k}: duplicate row in database`);
    have.set(k, r);
  }
  for (const [k, w] of want) {
    const h = have.get(k);
    if (!h) { problems.push(`${table} ${k}: missing from database`); continue; }
    for (const c of columns[table])
      if (canon(w[c]) !== canon(h[c]))
        problems.push(`${table} ${k}.${c}: expected ${canon(w[c])}, database has ${canon(h[c])}`);
  }
  for (const k of have.keys()) if (!want.has(k)) problems.push(`${table} ${k}: in database but not in src/data`);
}

// ---- 2. Rebuild from the database alone ----------------------------------------
const imagesOf = new Map();
for (const im of [...(db.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)) {
  if (!imagesOf.has(im.product_id)) imagesOf.set(im.product_id, []);
  imagesOf.get(im.product_id).push(im);
}
const notesOf = new Map((db.product_notes ?? []).map((n) => [n.product_id, n.internal_notes]));

const rebuilt = [...(db.products ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((p) => {
  const out = {
    id: p.id, slug: p.slug, status: p.status, internal: notesOf.get(p.id) ?? null,
    name: p.name, category: p.category_id, productType: p.product_type, description: p.description,
    images: (imagesOf.get(p.id) ?? []).filter((i) => i.is_public).map((i) => {
      const im = { assetId: i.asset_id, src: i.src, alt: i.alt, width: i.width, height: i.height };
      if (i.card_src !== null) im.card = { src: i.card_src, width: i.card_width, height: i.card_height };
      if (i.thumb_src !== null) im.thumb = { src: i.thumb_src, width: i.thumb_width, height: i.thumb_height };
      if (i.focus !== null) im.focus = i.focus;
      return im;
    }),
    productCode: p.product_code, price: p.price,
    // The website's spec list: the dedicated spec columns first (fixed order and
    // labels), then the additional specs kept in products.attributes.
    attributes: [
      ...(p.material !== null ? [{ label: "วัสดุ", value: p.material }] : []),
      ...(p.gold_weight !== null ? [{ label: "น้ำหนักทอง", value: p.gold_weight }] : []),
      ...(p.diamond_weight !== null ? [{ label: "น้ำหนักเพชร", value: p.diamond_weight }] : []),
      ...(p.ring_size !== null ? [{ label: "ไซซ์", value: p.ring_size }] : []),
      ...p.attributes,
    ],
    confirmed: {
      name: p.confirmed_name, category: p.confirmed_category, productType: p.confirmed_product_type,
      description: p.confirmed_description, productCode: p.confirmed_product_code,
      price: p.confirmed_price, attributes: p.confirmed_attributes,
    },
  };
  // Optional fields: present in products.ts only when set.
  const opt = { nameEn: p.name_en, material: p.material, diamondWeight: p.diamond_weight,
    goldWeight: p.gold_weight, ringSize: p.ring_size, verification: p.verification };
  for (const [k, v] of Object.entries(opt)) if (v !== null) out[k] = v;
  return out;
});
// Same normalisation on the source side: an optional field set to null is "not set".
const sourceProducts = source.products.map((p) => {
  const q = { ...p };
  for (const k of ["nameEn", "material", "diamondWeight", "goldWeight", "ringSize", "verification"])
    if (q[k] === null) delete q[k];
  return q;
});
if (rebuilt.length !== sourceProducts.length)
  problems.push(`rebuild: database has ${rebuilt.length} products, src/data has ${sourceProducts.length}`);
sourceProducts.forEach((sp, i) => {
  const rp = rebuilt[i];
  if (!rp) return;
  if (canon(rp) !== canon(sp)) {
    for (const k of new Set([...Object.keys(sp), ...Object.keys(rp)]))
      if (canon(sp[k]) !== canon(rp[k]))
        problems.push(`rebuild [${sp.id}] position ${i} field ${k}: src/data ${canon(sp[k])}, database ${canon(rp[k])}`);
  }
});
const rebuiltCats = [...(db.categories ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  .map((c) => ({ id: c.id, slug: c.slug, nameTh: c.name_th, nameEn: c.name_en, status: c.status }));
if (canon(rebuiltCats) !== canon(source.categories)) problems.push("rebuild: categories differ from src/data/categories.ts");

// ---- 3. Photos -------------------------------------------------------------------
const storedBy = new Map();
for (const im of db.product_images ?? []) {
  if (storedBy.has(im.asset_id)) problems.push(`photo ${im.asset_id} stored twice (${storedBy.get(im.asset_id)}, ${im.product_id})`);
  storedBy.set(im.asset_id, im.product_id);
}
const productOfGroup = new Map();
for (const p of source.products) {
  const groups = new Set();
  if (p.internal.ownerGroup) groups.add(p.internal.ownerGroup);
  for (const g of p.internal.mergedGroups ?? []) groups.add(g);
  for (const im of p.images) {
    const g = source.manifest.groups.find((x) => x.images.some((m) => m.stem === im.assetId));
    if (g) groups.add(g.id);
  }
  for (const g of groups) productOfGroup.set(g, p.id);
}
for (const g of source.manifest.groups) {
  const owner = productOfGroup.get(g.id);
  for (const m of g.images) {
    const at = storedBy.get(m.stem);
    if (owner && at !== owner) problems.push(`photo ${m.stem} (group ${g.id}) should belong to ${owner}, database: ${at ?? "missing"}`);
    if (!owner && at) problems.push(`photo ${m.stem} of group ${g.id} (${g.status}) is not a website product photo but is stored under ${at}`);
  }
}
for (const im of db.product_images ?? [])
  if (im.is_public)
    for (const src of [im.src, im.card_src, im.thumb_src])
      if (src && !existsSync(join(repoRoot, "public", src))) problems.push(`public photo file missing: public${src}`);

// ---- 4. Merges --------------------------------------------------------------------
const merges = [];
for (const p of source.products) {
  const mergedGroups = p.internal.mergedGroups ?? [];
  if (!mergedGroups.length) continue;
  const stored = notesOf.get(p.id)?.mergedGroups;
  if (canon(stored) !== canon(mergedGroups))
    problems.push(`merge [${p.id}]: notes.mergedGroups should be ${canon(mergedGroups)}, database has ${canon(stored ?? null)}`);
  for (const gid of mergedGroups) {
    const g = source.manifest.groups.find((x) => x.id === gid);
    if (!g) { problems.push(`merge [${p.id}]: group ${gid} not in catalog-manifest.json`); continue; }
    if ((db.products ?? []).some((r) => r.id === gid.toLowerCase()))
      problems.push(`merge [${p.id}]: merged group ${gid} still has its own product row ${gid.toLowerCase()}`);
    for (const m of g.images) {
      const row = (db.product_images ?? []).find((i) => i.asset_id === m.stem);
      if (!row) problems.push(`merge [${p.id}]: photo ${m.stem} of merged group ${gid} is missing`);
      else if (row.product_id !== p.id) problems.push(`merge [${p.id}]: photo ${m.stem} is stored under ${row.product_id}`);
      else if (row.is_public) problems.push(`merge [${p.id}]: photo ${m.stem} of merged group ${gid} is public; merged photos must stay hidden`);
    }
    merges.push(`${gid} -> ${p.id} (${g.images.length} photos, all hidden)`);
  }
}

// ---- Report ----------------------------------------------------------------------
const count = (t, f = () => true) => (db[t] ?? []).filter(f).length;
console.log("Catalog comparison: database vs src/data");
console.log(`  categories      ${count("categories")} (src/data ${source.categories.length})`);
console.log(`  products        ${count("products")} (src/data ${source.products.length}); published ${count("products", (p) => p.status === "published")} (src/data ${source.products.filter((p) => p.status === "published").length})`);
console.log(`  product_notes   ${count("product_notes")}`);
console.log(`  product_images  ${count("product_images")}; public ${count("product_images", (i) => i.is_public)} (src/data ${source.products.reduce((n, p) => n + p.images.length, 0)} photos on the site)`);
console.log(`  product_slug_redirects ${count("product_slug_redirects")} (src/data has no slug history: expected 0)`);
console.log(`  specs           ${count("products", (p) => p.material || p.gold_weight || p.diamond_weight || p.ring_size)} products use dedicated spec columns; ${(db.products ?? []).reduce((n, p) => n + (p.attributes?.length ?? 0), 0)} additional specs in attributes`);
console.log(`  merged groups   ${merges.join("; ") || "none"}`);
console.log(`  not imported    ${notImported.map((g) => `${g.id} (${g.status})`).join(", ")}`);
if (problems.length) {
  console.log(`\nFAIL: ${problems.length} difference(s):`);
  for (const p of problems.slice(0, 200)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log("\nPASS: the database matches src/data exactly (rows, rebuilt products, photo mapping, files, merges).");
