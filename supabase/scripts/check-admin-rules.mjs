#!/usr/bin/env node
// Tests src/lib/admin-rules.ts (Admin UI form checks, patches, photo order
// plan, Thai error messages). Pure: no network, no database.
//
//   node supabase/scripts/check-admin-rules.mjs
//
// The database is the real gate; Docker test section 7g proves that the same
// writes are accepted for an admin (aal2) and refused for everyone else.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repoRoot } from "./lib/catalog-source.mjs";

function load() {
  const tsc = join(repoRoot, "node_modules/typescript/bin/tsc");
  if (!existsSync(tsc)) throw new Error("TypeScript not found: run `pnpm install` first.");
  const out = mkdtempSync(join(tmpdir(), "kr-admin-rules-"));
  try {
    execFileSync(process.execPath, [
      tsc, "--module", "commonjs", "--target", "es2022", "--strict", "--skipLibCheck",
      "--rootDir", join(repoRoot, "src/lib"), "--outDir", out, join(repoRoot, "src/lib/admin-rules.ts"),
    ], { stdio: "inherit" });
    return createRequire(join(out, "index.js"))("./admin-rules.js");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

const R = load();
const problems = [];
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) problems.push(msg); };
const eq = (a, b, msg) => check(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

const cats = [{ id: "gold" }, { id: "diamond" }];
const row = {
  id: "kr-001", slug: "kr-001", status: "published", sort_order: 1, name: "แหวนทอง", name_en: "Gold ring",
  category_id: "gold", product_type: null, description: null, product_code: null, price: "1500.00",
  attributes: [{ label: "สี", value: "เหลือง" }], material: "ทองคำ", gold_weight: null, diamond_weight: null,
  ring_size: "52", verification: "owner-confirmed", confirmed_name: true, confirmed_category: true,
  confirmed_product_type: false, confirmed_description: false, confirmed_product_code: false,
  confirmed_price: true, confirmed_attributes: true, created_at: "2026-12-01T00:00:00+00:00",
  updated_at: "2026-12-02T00:00:00.123456+00:00",
};
const form = (o = {}) => ({ ...R.rowToForm(row), ...o });
const errs = (f) => R.formToValues(f, cats).errors ?? {};

// ---- rowToForm / formToValues / diffPatch round trip --------------------------
const back = R.formToValues(R.rowToForm(row), cats);
check(back.errors === null, `unchanged row must validate: ${JSON.stringify(back.errors)}`);
eq(R.diffPatch(row, back.values), {}, "unchanged form gives an empty patch (price 1500.00 == 1500)");
check(!R.formIsDirty(row, R.rowToForm(row)), "unchanged form is not dirty");
check(R.formIsDirty(row, form({ name: "x" })), "edited form is dirty");
check(!R.formIsDirty(null, R.emptyForm()), "empty new form is not dirty");

const edited = R.formToValues(form({ name: "  แหวนทองใหม่ ", price: "1,990.5", material: "  ทองคำ\u00A0 18K " }), cats);
eq(R.diffPatch(row, edited.values), { name: "แหวนทองใหม่", price: 1990.5, material: "ทองคำ 18K" },
  "patch holds only changed columns, trimmed / parsed / spec-cleaned");

// ---- every confirmation rule of 0002 ---------------------------------------
check(errs(form({ confirmed_name: false })).confirmed_name, "name without confirmed_name is refused");
check(errs(form({ name: "", confirmed_name: false })).confirmed_name, "name_en without confirmed_name is refused");
check(!errs(form({ name: "", name_en: "", confirmed_name: false })).confirmed_name, "no name: confirmed_name not needed");
check(errs(form({ confirmed_category: false })).confirmed_category, "category without confirmed_category is refused");
check(errs(form({ category_id: "nope" })).category_id, "unknown category is refused");
check(errs(form({ product_type: "ring" })).confirmed_product_type, "type without confirmed flag is refused");
check(errs(form({ product_type: "hat", confirmed_product_type: true })).product_type, "unknown type is refused");
check(errs(form({ description: "สวย" })).confirmed_description, "description without confirmed flag is refused");
check(errs(form({ product_code: "A1" })).confirmed_product_code, "code without confirmed flag is refused");
check(errs(form({ product_code: "A1", confirmed_product_code: true, verification: "photo-needs-owner-confirmation" })).product_code,
  "unverified photo with a code is refused");
check(errs(form({ verification: "maybe" })).verification, "unknown verification is refused");
check(errs(form({ confirmed_price: false })).confirmed_price, "price without confirmed flag is refused");
for (const bad of ["-1", "abc", "1.234", "1e5", "1234567890123"]) check(errs(form({ price: bad })).price, `price "${bad}" is refused`);
for (const good of ["0", "1500", "1500.5", "999999999999.99"]) check(!errs(form({ price: good })).price, `price "${good}" is accepted`);
check(errs(form({ confirmed_attributes: false })).confirmed_attributes, "specs without confirmed_attributes are refused");
check(!errs(form({ material: "", ring_size: "", attributes: [], confirmed_attributes: false })).confirmed_attributes,
  "no specs: confirmed_attributes not needed");
for (const bad of ["", "A", "a b", "a--b", "-a", "a-", "ก"]) check(errs(form({ slug: bad })).slug, `slug "${bad}" is refused`);
check(!errs(form({ slug: "gold-ring-01" })).slug, "slug gold-ring-01 is accepted");

// ---- spec rules come from spec-rules.ts (parity with 0004 is proven in Docker 7g)
check(/ช่องของตัวเอง/.test(errs(form({ attributes: [{ label: "Ring Size", value: "52" }] })).attributes ?? ""), "dedicated label in attributes is refused");
check(/ซ้ำ/.test(errs(form({ attributes: [{ label: "สี", value: "a" }, { label: " สี", value: "b" }] })).attributes ?? ""), "duplicate label is refused");
check(/ไม่ว่าง/.test(errs(form({ attributes: [{ label: "สี", value: "\u200B" }] })).attributes ?? ""), "blank value is refused");
check(/40/.test(errs(form({ attributes: [{ label: "ก".repeat(41), value: "x" }] })).attributes ?? ""), "long label is refused");
check(/20/.test(errs(form({ attributes: Array.from({ length: 21 }, (_, i) => ({ label: `l${i}`, value: "v" })) })).attributes ?? ""),
  "more than 20 specs are refused");

// ---- publish rule = database rule + website rule (isPublishable) -----------
eq(R.publishProblems(row, 1), [], "complete product with a public photo can be published");
eq(R.publishProblems({ ...row, name: null }, 1).length, 1, "no name blocks publishing");
eq(R.publishProblems({ ...row, confirmed_category: false }, 1).length, 1, "unconfirmed category blocks publishing");
eq(R.publishProblems(row, 0).length, 1, "no public photo blocks publishing");

// ---- photos ----------------------------------------------------------------
check(R.showProblem({ hidden_reason: "photo-file-missing" }, "alt") !== null, "a photo without a file cannot be shown");
check(R.showProblem({ hidden_reason: "near-duplicate" }, " ") !== null, "a photo without alt cannot be shown");
check(R.showProblem({ hidden_reason: "near-duplicate" }, "แหวน") === null, "a duplicate with alt can be shown");
check(R.altProblem({ is_public: true }, "") !== null, "a public photo needs alt");
check(R.altProblem({ is_public: false }, "") === null, "a hidden photo may have no alt");
const imgs = [{ id: 10, sort_order: 0 }, { id: 11, sort_order: 1 }, { id: 12, sort_order: 5 }];
const plan = R.swapPlan(imgs, 10, 11);
eq(plan, [{ id: 10, sort_order: 6 }, { id: 11, sort_order: 0 }, { id: 10, sort_order: 1 }], "swap goes through a free place above all photos");
// simulate the plan row by row: (product_id, sort_order) must stay unique at every step
const state = new Map(imgs.map((i) => [i.id, i.sort_order]));
let unique = true;
for (const st of plan) { state.set(st.id, st.sort_order); if (new Set(state.values()).size !== state.size) unique = false; }
check(unique, "every swap step keeps photo order unique");
eq([...state.entries()], [[10, 1], [11, 0], [12, 5]], "swap result");
eq(R.nextSortOrder([{ sort_order: 3 }, { sort_order: 31 }]), 32, "new product goes after the last one");

// ---- audit diff ------------------------------------------------------------
eq(R.changedFields({ action: "UPDATE", old_data: { a: 1, b: [1], updated_at: "x" }, new_data: { a: 1, b: [2], updated_at: "y" } }),
  ["b"], "audit diff ignores updated_at");

// ---- Thai messages for database errors -------------------------------------
const m = (e) => R.dbErrorMessage(e);
check(/ไม่มีสิทธิ์/.test(m({ code: "42501", message: "new row violates row-level security policy for table \"products\"" })), "42501 -> no permission");
check(/slug นี้ถูกใช้/.test(m({ code: "23505", message: 'duplicate key value violates unique constraint "products_slug_key"' })), "slug taken");
check(/URL เก่า/.test(m({ code: "23505", message: 'slug "a" is an old URL of product b and cannot be reused' })), "old slug");
check(/ติ๊กยืนยันชื่อ/.test(m({ code: "23514", message: 'new row for relation "products" violates check constraint "products_name_confirmed"' })), "constraint by name");
check(/ช่องของตัวเอง/.test(m({ code: "23514", message: "products_attributes_dedicated_label: spec 1 label ..." })), "spec trigger message");
check(m({ code: "XX000", message: "?" }) === "บันทึกไม่สำเร็จ", "unknown error -> generic message");

if (problems.length) {
  console.error(`FAIL: ${problems.length} of ${checks} checks\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`PASS: ${checks} admin-rules checks`);
