// Loads the catalog exactly as the website builds it (src/data/*.ts) and turns
// it into the rows the Phase 2 tables should hold.
//
// Source of truth: src/data/products.ts, src/data/categories.ts and
// src/data/catalog-manifest.json. Nothing here edits those files; they are
// compiled to a temporary folder with the repository's own TypeScript and the
// compiled `products` array (after every owner rule in products.ts has run) is
// what gets imported.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** Compile src/data with the repo's TypeScript and return the runtime objects. */
export function loadSource() {
  const tsc = join(repoRoot, "node_modules/typescript/bin/tsc");
  if (!existsSync(tsc)) throw new Error("TypeScript not found: run `pnpm install` first.");
  const out = mkdtempSync(join(tmpdir(), "kr-catalog-"));
  try {
    execFileSync(process.execPath, [
      tsc, "--module", "commonjs", "--target", "es2020", "--strict",
      "--resolveJsonModule", "--esModuleInterop", "--skipLibCheck",
      "--outDir", out,
      join(repoRoot, "src/data/products.ts"),
      join(repoRoot, "src/data/categories.ts"),
      join(repoRoot, "src/data/validate.ts"),
    ], { stdio: "inherit" });
    const req = createRequire(join(out, "index.js"));
    const { products } = req("./products.js");
    const { categories } = req("./categories.js");
    const { validateCatalog } = req("./validate.js");
    const manifest = req("./catalog-manifest.json");
    const problems = validateCatalog();
    if (problems.length) throw new Error(`src/data fails validateCatalog():\n${problems.join("\n")}`);
    // JSON round trip: drops keys whose value is undefined, as the database would.
    return JSON.parse(JSON.stringify({ products, categories, manifest }));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

const orNull = (v) => (v === undefined ? null : v);

/**
 * The four specs stored in their own products columns (the primary data), in
 * the order products.ts puts them at the start of Product.attributes, with the
 * label the website shows. products.attributes (jsonb) holds only the specs
 * that follow them, so nothing is stored twice.
 */
export const dedicatedSpecs = [
  { field: "material", column: "material", label: "วัสดุ" },
  { field: "goldWeight", column: "gold_weight", label: "น้ำหนักทอง" },
  { field: "diamondWeight", column: "diamond_weight", label: "น้ำหนักเพชร" },
  { field: "ringSize", column: "ring_size", label: "ไซซ์" },
];

/**
 * Product.attributes minus the dedicated specs. Throws unless the list is
 * exactly [dedicated specs that are set, in order] + [other specs], so the
 * website's list can always be rebuilt from the columns plus the jsonb.
 */
export function additionalAttributes(p) {
  const lead = dedicatedSpecs.filter((s) => p[s.field]).map((s) => ({ label: s.label, value: p[s.field] }));
  const head = p.attributes.slice(0, lead.length).map((a) => ({ label: a.label, value: a.value }));
  if (JSON.stringify(head) !== JSON.stringify(lead))
    throw new Error(`[${p.id}] attributes do not start with its dedicated specs: ${JSON.stringify(p.attributes)}`);
  const rest = p.attributes.slice(lead.length);
  for (const a of rest)
    if (dedicatedSpecs.some((s) => s.label === a.label))
      throw new Error(`[${p.id}] spec "${a.label}" would be stored twice (it has a dedicated column)`);
  return rest;
}
const publicFile = (src) => existsSync(join(repoRoot, "public", src));
const fileHash = (src) => createHash("sha256").update(readFileSync(join(repoRoot, "public", src))).digest("hex");

/**
 * Build the expected table rows. Throws if the source cannot be mapped without
 * guessing (an image that is in no manifest group, a group used twice, ...).
 */
export function buildExpected({ products, categories, manifest }) {
  const groupById = new Map(manifest.groups.map((g) => [g.id, g]));
  const groupOfStem = new Map();
  for (const g of manifest.groups)
    for (const im of g.images) {
      if (groupOfStem.has(im.stem)) throw new Error(`stem ${im.stem} is in two manifest groups`);
      groupOfStem.set(im.stem, g);
    }

  // product_slug_redirects stays empty: src/data has no slug history yet.
  const rows = { categories: [], products: [], product_notes: [], product_images: [], product_slug_redirects: [] };

  categories.forEach((c, i) => rows.categories.push({
    id: c.id, slug: c.slug, name_th: c.nameTh, name_en: c.nameEn, status: c.status, sort_order: i,
  }));

  const usedGroups = new Map();
  products.forEach((p, i) => {
    rows.products.push({
      id: p.id, slug: p.slug, status: p.status, sort_order: i,
      name: p.name, name_en: orNull(p.nameEn), category_id: p.category, product_type: p.productType,
      description: p.description, product_code: p.productCode, price: p.price, attributes: additionalAttributes(p),
      material: orNull(p.material), gold_weight: orNull(p.goldWeight), diamond_weight: orNull(p.diamondWeight),
      ring_size: orNull(p.ringSize), verification: orNull(p.verification),
      confirmed_name: p.confirmed.name, confirmed_category: p.confirmed.category,
      confirmed_product_type: p.confirmed.productType, confirmed_description: p.confirmed.description,
      confirmed_product_code: p.confirmed.productCode, confirmed_price: p.confirmed.price,
      confirmed_attributes: p.confirmed.attributes,
    });
    rows.product_notes.push({ product_id: p.id, internal_notes: p.internal });

    const ownerGroup = p.internal.ownerGroup;
    if (!ownerGroup) {
      // Early intake photos: not in the manifest, all shown.
      p.images.forEach((im, k) => {
        if (groupOfStem.has(im.assetId)) throw new Error(`[${p.id}] ${im.assetId} is in the manifest but the product has no ownerGroup`);
        rows.product_images.push(imageRow(p.id, im, k, { source_group: null, role: null, md5: null }));
      });
      return;
    }

    // Groups this product draws photos from: its own group first, then any group
    // merged into it by an owner rule (kr-v2-003a takes 003b and 003c), in the
    // order their photos appear on the site, then groups recorded in
    // internal.mergedGroups that add no public photo (kr-008 takes KR-V2-008).
    const groups = [ownerGroup];
    for (const im of p.images) {
      const g = groupOfStem.get(im.assetId);
      if (!g) throw new Error(`[${p.id}] image ${im.assetId} is in no manifest group`);
      if (!groups.includes(g.id)) groups.push(g.id);
    }
    for (const gid of p.internal.mergedGroups ?? []) if (!groups.includes(gid)) groups.push(gid);
    const shownHashes = new Set(p.images.filter((im) => publicFile(im.src)).map((im) => fileHash(im.src)));
    for (const gid of groups) {
      const g = groupById.get(gid);
      if (!g) throw new Error(`[${p.id}] manifest group ${gid} not found`);
      if (g.status !== "integrated") throw new Error(`[${p.id}] uses group ${gid} with status ${g.status}`);
      if (usedGroups.has(gid)) throw new Error(`group ${gid} used by ${usedGroups.get(gid)} and ${p.id}`);
      usedGroups.set(gid, p.id);
    }

    const visible = new Map(p.images.map((im) => [im.assetId, im]));
    let k = 0;
    const order = [];
    for (const gid of groups)
      for (const m of groupById.get(gid).images) {
        const shown = visible.get(m.stem);
        const meta = { source_group: gid, role: m.role, md5: m.md5 };
        if (shown) {
          const v = m.variants;
          if (shown.src !== v.gallery.src || shown.width !== v.gallery.width || shown.height !== v.gallery.height)
            throw new Error(`[${p.id}] ${m.stem}: product image differs from manifest gallery variant`);
          rows.product_images.push(imageRow(p.id, shown, k, meta));
          order.push(m.stem);
        } else {
          rows.product_images.push({
            product_id: p.id, asset_id: m.stem, ...meta, sort_order: k, is_public: false,
            hidden_reason: !publicFile(m.variants.gallery.src) ? "photo-file-missing"
              : shownHashes.has(fileHash(m.variants.gallery.src)) ? "exact-duplicate" : "near-duplicate",
            src: m.variants.gallery.src, width: m.variants.gallery.width, height: m.variants.gallery.height, alt: null,
            card_src: m.variants.card.src, card_width: m.variants.card.width, card_height: m.variants.card.height,
            thumb_src: m.variants.thumb.src, thumb_width: m.variants.thumb.width, thumb_height: m.variants.thumb.height,
            focus: null,
          });
        }
        k += 1;
      }
    const siteOrder = p.images.map((im) => im.assetId);
    if (JSON.stringify(order) !== JSON.stringify(siteOrder))
      throw new Error(`[${p.id}] photo order would change: ${siteOrder} vs ${order}`);
  });

  const notImported = manifest.groups.filter((g) => !usedGroups.has(g.id));
  for (const g of notImported)
    if (g.status === "integrated") throw new Error(`integrated group ${g.id} is not used by any product`);

  return { rows, notImported: notImported.map((g) => ({ id: g.id, status: g.status, reason: g.holdReason })) };
}

function imageRow(productId, im, sort, meta) {
  return {
    product_id: productId, asset_id: im.assetId, ...meta, sort_order: sort, is_public: true, hidden_reason: null,
    src: im.src, width: im.width, height: im.height, alt: im.alt,
    card_src: im.card?.src ?? null, card_width: im.card?.width ?? null, card_height: im.card?.height ?? null,
    thumb_src: im.thumb?.src ?? null, thumb_width: im.thumb?.width ?? null, thumb_height: im.thumb?.height ?? null,
    focus: im.focus ?? null,
  };
}

/** Column order used by the seed and by the comparison. */
export const columns = {
  categories: ["id", "slug", "name_th", "name_en", "status", "sort_order"],
  products: [
    "id", "slug", "status", "sort_order", "name", "name_en", "category_id", "product_type", "description",
    "product_code", "price", "attributes", "material", "gold_weight", "diamond_weight", "ring_size", "verification",
    "confirmed_name", "confirmed_category", "confirmed_product_type", "confirmed_description",
    "confirmed_product_code", "confirmed_price", "confirmed_attributes",
  ],
  product_notes: ["product_id", "internal_notes"],
  product_images: [
    "product_id", "asset_id", "source_group", "role", "sort_order", "is_public", "hidden_reason", "src", "width",
    "height", "alt", "card_src", "card_width", "card_height", "thumb_src", "thumb_width", "thumb_height", "focus", "md5",
  ],
  product_slug_redirects: ["old_slug", "product_id"],
};
export const jsonColumns = new Set(["attributes", "internal_notes"]);
