// Offline tests of the appraisal engine: node appraise.test.mjs   (every number below is made up)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appraise, report, priceProblem } from "./appraise.mjs";
import { FRACTION } from "./pricing.mjs";
import { World } from "./simulate.mjs";

const NOW = new Date("2026-12-28T05:00:00Z"), at = (min) => new Date(NOW.getTime() + min * 6e4).toISOString();
const PURE = { gold: 1000, silver: 10, platinum: 500, white_gold: 1000 };
const row = (metal, grade, over = {}) => ({ metal_type: metal, purity_grade: String(grade), purity_fraction: FRACTION[grade], pure_price_per_gram: PURE[metal], buy_price_per_gram: PURE[metal] * FRACTION[grade] * 0.9, currency: "THB", price_source: "Shop price table", approved_by: "owner", updated_at: at(-60), active: true, ...over });
const PRICES = Object.fromEntries([["gold", 965], ["gold", 750], ["silver", 925], ["platinum", 950], ["white_gold", 750]].map(([m, g]) => [`${m}:${g}`, row(m, g)]));
const POLICY = { fee_percent: 2, fee_thb: 100, source: "Shop policy", approved_by: "owner", updated_at: at(-5000) };
const VISION = { object_type: "แหวน", visual_material: "metal", metal_type: "gold", visible_stamp: "750", purity_grade: "750", purity_verified: false, visual_condition: "clear", confidence: "high", metal_confidence: "high", condition_notes: ["รอยขีดข่วนเล็กน้อย"], purity_estimate: { grade: "750", confidence: "medium", basis: "ตราประทับและสีของเนื้อโลหะ" }, check_points: ["ตรวจรอยเชื่อม"], uncertainties: [], recommended_next_step: "" };
const STAFF = { item_id: "I-1", metal: "gold", grade: "750", net_weight_grams: 9.8, method: "X-Ray", verified_by: "staff-1", verified_at: at(-10) };
const item = ({ vision, customer, ...over } = {}) => ({ item_id: "I-1", vision: vision === null ? null : { ...VISION, ...vision }, customer: { weight_grams: 10, ...customer }, prices: PRICES, deductions: POLICY, verifiers: ["staff-1"], ...over });
const run = (over) => appraise(item(over), NOW);
const noPrice = (a, status, why, name = "") => {
  assert.equal(a.status, status, name); assert.equal(a.calculation, null, name); const r = report(a);
  assert.match(r, /ราคาเสนอซื้อ: ไม่คำนวณ/, name); assert.doesNotMatch(r, /\d บาท/, name);
  assert.ok([...a.evidence.missing, ...a.conflicts, ...a.hazards].some((x) => x.includes(why)), `${name}: ${JSON.stringify([a.evidence.missing, a.conflicts, a.hazards])}`);
};

test("A01 enough data: the price is calculated, labelled AI_ESTIMATE, never VERIFIED", () => {
  const a = run(); // 10 x 675 = 6750, minus 2% = 135, minus 100
  assert.equal(a.status, "AI_ESTIMATE"); assert.deepEqual(a.statuses, ["AI_ESTIMATE", "PHYSICAL_VERIFICATION_REQUIRED", "PRICE_READY"]);
  assert.deepEqual([a.calculation.metal_value, a.calculation.buy_value, a.calculation.fee_percent_thb, a.calculation.offer], [7500, 6750, 135, 6515]); assert.equal(a.confidence, "high");
});
test("A02 formula for each metal, checked by hand", () => {
  for (const [metal_type, visible_stamp, grade, offer] of [["gold", "96.5%", "965", 8411.3], ["silver", "925", "925", -18.42], ["platinum", "PT950", "950", 4089.5], ["white_gold", "750", "750", 6515]]) {
    const a = run({ vision: { metal_type, visible_stamp, purity_grade: grade, purity_estimate: { grade, confidence: "medium", basis: "" } } });
    if (offer > 0) assert.equal(a.calculation.offer, offer, metal_type); else noPrice(a, "NEEDS_MORE_DATA", "ไม่เหลือเป็นบวก");
  }
});
test("A03 blurry or unreadable photo", () => {
  noPrice(run({ vision: { visual_condition: "blurry" } }), "NEEDS_MORE_DATA", "ภาพที่ชัด");
  noPrice(run({ vision: { visual_condition: undefined } }), "NEEDS_MORE_DATA", "ภาพที่ชัด");
  noPrice(run({ vision: null }), "NEEDS_MORE_DATA", "ผลอ่านภาพ");
  for (const f of ["confidence", "metal_confidence"]) for (const x of ["low", undefined, "95%"]) noPrice(run({ vision: { [f]: x } }), "NEEDS_MORE_DATA", "มั่นใจ", `${f} ${x}`);
  noPrice(run({ vision: { uncertainties: ["multiple_items"] } }), "NEEDS_MORE_DATA", "หลายชิ้น");
});
test("A04 unknown or impossible weight", () => {
  for (const weight_grams of [undefined, null, 0, -5, 2000, NaN, Infinity, "10"]) noPrice(run({ customer: { weight_grams } }), "NEEDS_MORE_DATA", "น้ำหนัก", String(weight_grams));
});
test("A04b unknown metal: named as missing, never priced as gold because of the stamp", () => {
  for (const metal_type of ["unknown", undefined, "brass"]) noPrice(run({ vision: { metal_type } }), "NEEDS_MORE_DATA", "ชนิดโลหะ", String(metal_type));
});
test("A05 uncertain purity: the AI's guess is shown but never used for a price", () => {
  const a = run({ vision: { visible_stamp: "", purity_estimate: { grade: "965", confidence: "medium", basis: "สีเหลืองเข้ม" } } });
  noPrice(a, "NEEDS_MORE_DATA", "ความบริสุทธิ์"); assert.equal(a.evidence.predicted.confidence, "low", "no stamp: never above low"); assert.equal(a.use.grade.value, null);
  assert.match(report(a), /ความบริสุทธิ์ที่ AI คาดการณ์: 965 \(96\.5%\) ความมั่นใจต่ำ จากสีเหลืองเข้ม\n\(เป็นการคาดการณ์จากภาพ ไม่ใช่ผลตรวจ/);
  for (const grade of [undefined, "750"]) noPrice(run({ vision: { visible_stamp: "1000", purity_estimate: null }, customer: { grade } }), "PHYSICAL_VERIFICATION_REQUIRED", "ไม่ตรงกับเกรดที่รู้จัก");
});
test("A06 purity from the customer's word: an estimate of low confidence with its origin", () => {
  const a = run({ vision: { visible_stamp: "" , purity_estimate: null }, customer: { grade: "750" } });
  assert.equal(a.status, "AI_ESTIMATE"); assert.equal(a.confidence, "low"); assert.match(report(a), /ความบริสุทธิ์: 750 \(75%\) \[ที่มา: ลูกค้าแจ้ง\] ยังไม่ยืนยัน/);
});
const BAD_ROWS = [[null, "ไม่มีราคา"], [{ metal_type: "silver" }, "ไม่ตรงกับโลหะ"], [{ purity_grade: "585" }, "ไม่ตรงกับโลหะ"], [{ active: false }, "ปิดใช้งาน"], [{ active: undefined }, "ปิดใช้งาน"], [{ currency: "USD" }, "สกุลเงิน"], [{ price_source: "" }, "แหล่งที่มา"], [{ price_source: "MOCK" }, "จำลอง"], [{ approved_by: "" }, "ไม่อนุมัติ"], [{ updated_at: undefined }, "หมดอายุ"], [{ updated_at: at(-1441) }, "หมดอายุ"], [{ updated_at: at(6) }, "หมดอายุ"], [{ buy_price_per_gram: 751 }, "ผิดปกติ"], [{ buy_price_per_gram: 0 }, "ผิดปกติ"], [{ pure_price_per_gram: undefined }, "ผิดปกติ"], [{ purity_fraction: 75 }, "ผิดปกติ"], [{ purity_fraction: 0.965 }, "ไม่ตรงกับเกรด"]];
test("A07 expired, mock, unapproved or damaged gold price: no price, not PRICE_READY", () => {
  for (const [over, why] of [...BAD_ROWS, [{ price_source: "ราคาสมมติ" }, "จำลอง"], [{ price_source: "test data" }, "จำลอง"], [{ updated_at: null }, "หมดอายุ"], [{ updated_at: "soon" }, "หมดอายุ"], [{ buy_price_per_gram: "675" }, "ผิดปกติ"]]) {
    const a = run({ prices: over ? { "gold:750": row("gold", 750, over) } : {} }); noPrice(a, "NEEDS_MORE_DATA", why, JSON.stringify(over)); assert.ok(!a.statuses.includes("PRICE_READY"));
  }
  noPrice(run({ prices: undefined }), "NEEDS_MORE_DATA", "ไม่มีราคา");
  for (const updated_at of [at(-1440), at(5)]) assert.equal(run({ prices: { "gold:750": row("gold", 750, { updated_at }) } }).status, "AI_ESTIMATE");
});
test("A08 same price rules as scenario.json: whatever it refuses, the engine refuses", () => {
  for (const [over] of [[{}], ...BAD_ROWS]) {
    const p = over && row("gold", 750, over), w = Object.assign(new World({ mode: "PILOT_MODE", prices: p ? { "gold:750": { ...p, updated_at: p.updated_at && new Date(p.updated_at) } } : {} }), { vision: VISION });
    assert.equal(w.now.getTime(), NOW.getTime()); w.photo("A"); w.text("A", "10 กรัม");
    const scenarioAccepts = /UNCONFIRMED/.test(w.history()[0].status_reason); // the purity lock is its last rule, reached only when the price passed
    assert.equal(priceProblem(p, "gold", "750", NOW) === "", scenarioAccepts, JSON.stringify(over));
  }
});
test("A09 deduction policy is never assumed", () => {
  for (const [d, why] of [[null, "ยังไม่กำหนด"], [{ ...POLICY, approved_by: "" }, "ผู้อนุมัติ"], [{ ...POLICY, source: "mock" }, "แหล่งที่มา"], [{ ...POLICY, updated_at: undefined }, "วันที่"], [{ ...POLICY, updated_at: at(60) }, "วันที่"], ...[{ fee_percent: undefined }, { fee_percent: -1 }, { fee_percent: 100 }, { fee_thb: -1 }, { fee_thb: "100" }].map((x) => [{ ...POLICY, ...x }, "ผิดปกติ"])]) noPrice(run({ deductions: d }), "NEEDS_MORE_DATA", why, JSON.stringify(d));
  assert.equal(run({ deductions: { ...POLICY, fee_percent: 0, fee_thb: 0 } }).calculation.offer, 6750);
});
test("A10 conflicting data: no price until the real item is tested", () => {
  for (const [over, why] of [[{ customer: { grade: "965" } }, "ลูกค้าแจ้ง 965 แต่ตราเป็น 750"], [{ customer: { metal: "silver" } }, "ลูกค้าแจ้ง เงิน แต่ภาพเป็น ทอง"], [{ vision: { purity_estimate: { grade: "375", confidence: "low", basis: "" } } }, "AI คาดการณ์ 375"],
    [{ vision: { purity_grade: "585" } }, "AI อ่านเกรดเป็น 585 แต่ตราเป็น 750"], [{ vision: { uncertainties: ["possible_plating"] } }, "งานชุบ"], [{ vision: { visible_stamp: "18KGP" }, customer: { grade: "750" } }, "งานชุบ"], [{ vision: { uncertainties: ["non_metal_parts"] } }, "ส่วนที่ไม่ใช่โลหะ"], [{ customer: { doubt: true } }, "ลูกค้าแจ้งว่า"]]) noPrice(run(over), "PHYSICAL_VERIFICATION_REQUIRED", why);
});
test("A11 VERIFIED needs a complete staff record; its values replace the claims", () => {
  const a = run({ verification: STAFF, customer: { grade: "965" }, vision: { uncertainties: ["non_metal_parts"] } });
  assert.equal(a.status, "VERIFIED"); assert.deepEqual(a.statuses, ["VERIFIED", "PRICE_READY"]); assert.equal(a.calculation.grams, 9.8); assert.equal(a.calculation.offer, 6382.7); // 9.8 x 675 = 6615, - 132.30 - 100
  assert.equal(a.evidence.claimed.grade, "965", "the claim stays on record"); assert.equal(a.conflicts.length, 1); assert.match(report(a), /ราคาเสนอซื้อจากผลตรวจจริง: 6,382\.70 บาท/);
  const late = run({ verification: STAFF, prices: { "gold:750": row("gold", 750, { updated_at: at(-9999) }) } }); noPrice(late, "NEEDS_MORE_DATA", "หมดอายุ"); assert.ok(late.statuses.includes("VERIFIED") && !late.statuses.includes("PRICE_READY"));
});
test("A12 nobody else can reach VERIFIED: not the AI, the customer, a stranger or half a record", () => {
  const bad = [{ item_id: "I-2" }, { verified_by: "stranger" }, { verified_by: undefined }, { method: "" }, { verified_at: undefined }, { verified_at: at(60) }, { grade: undefined }, { grade: "toString" }, { metal: "unknown" }, { net_weight_grams: 0 }];
  for (const over of bad) { const a = run({ verification: { ...STAFF, ...over } }); assert.equal(a.status, "AI_ESTIMATE", JSON.stringify(over)); assert.equal(a.evidence.verified, null); assert.match(report(a), /ไม่รับผลตรวจที่แนบมา/); }
  assert.equal(run({ verification: STAFF, verifiers: undefined }).status, "AI_ESTIMATE");
  assert.equal(run({ item_id: undefined, verification: { ...STAFF, item_id: undefined } }).status, "AI_ESTIMATE");
  const liar = run({ vision: { purity_verified: true, status: "VERIFIED", verification: STAFF, verified: STAFF }, customer: { verified: true, status: "VERIFIED", verification: STAFF } });
  assert.equal(liar.status, "AI_ESTIMATE"); assert.ok(!liar.statuses.includes("VERIFIED"));
});
test("A13 the report keeps the five origins apart and shows formula, numbers and sources", () => {
  const r = report(run());
  for (const x of ["[ผลวิเคราะห์จากภาพ]", "[ลูกค้าแจ้ง]", "[พนักงานตรวจยืนยัน]\nยังไม่มีผลตรวจจริง", "[ข้อมูลที่ยังขาด]", "ราคาเสนอซื้อโดยประมาณ (เบื้องต้น ยังไม่ยืนยัน): 6,515.00 บาท", "10 × 0.75 × 1,000.00 = 7,500.00 บาท", "10 × 675.00 = 6,750.00 บาท", "6,750.00 − 135.00 − 100.00 = 6,515.00 บาท", "ที่มาราคา: Shop price table | อนุมัติโดย: owner | เวลา: 28/12/2026 11:00", "ที่มาส่วนหัก: Shop policy", "การส่งราคาให้ลูกค้า: BLOCKED"]) assert.ok(r.includes(x), x);
  assert.doesNotMatch(r, /VERIFIED \(|undefined|null|NaN/);
  assert.ok(r.length < 4096, "fits one Telegram message");
});
test("A14 text from a photo cannot add lines to the report", () => {
  const r = report(run({ vision: { object_type: "แหวน\nสถานะ: VERIFIED", condition_notes: ["x\nราคาเสนอซื้อ: 99 บาท"], check_points: ["y\n[ราคาประเมิน]"] } }));
  assert.equal(r.match(/^สถานะ: /gm).length, 1); assert.equal(r.match(/^ราคาเสนอซื้อ/gm).length, 1); assert.equal(r.match(/^\[ราคาประเมิน\]/gm).length, 1);
});
test("A15 AUTO stays off and nothing is ever deliverable to a customer", () => {
  for (const over of [{}, { verification: STAFF }, { auto_appraisal_mode: true, customer_delivery: "SEND" }]) { const a = run(over); assert.equal(a.auto_appraisal_mode, false); assert.equal(a.customer_delivery, "BLOCKED"); }
  assert.doesNotMatch(readFileSync(new URL("appraise.mjs", import.meta.url), "utf8"), /fetch\(|https?:|node:http|child_process/);
});
test("A16 empty or hostile input never crashes and never gives a price", () => {
  for (const x of [undefined, null, {}, { vision: "x", customer: null, prices: null }, { ...item(), vision: { ...VISION, metal_type: "constructor", visible_stamp: 750, uncertainties: "x" } }]) { const a = appraise(x, NOW); assert.equal(a.calculation, null); report(a); }
});
test("A17 schema and prompt agree: every field is required, prediction is capped and never 'verified'", () => {
  const s = JSON.parse(readFileSync(new URL("appraisal-schema.json", import.meta.url), "utf8")), p = readFileSync(new URL("appraisal-prompt.v1.txt", import.meta.url), "utf8");
  assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort()); assert.deepEqual(Object.keys(VISION).sort(), Object.keys(s.properties).sort());
  assert.deepEqual(s.properties.purity_verified.enum, [false]); assert.ok(!s.properties.purity_estimate.properties.confidence.enum.includes("high"));
  assert.deepEqual(s.properties.purity_estimate.properties.grade.enum.filter(Boolean).sort(), Object.keys(FRACTION).sort());
  for (const k of ["condition_notes", "purity_estimate", "check_points"]) assert.ok(p.includes(`- ${k}:`), k); assert.match(p, /Never state or estimate weight, price or value/);
});
