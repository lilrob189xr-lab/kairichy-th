// Offline gold appraisal: turns what the AI saw, what the customer said, what staff tested and the
// shop's own prices into one appraisal with a price, the working behind it, and a status.
//   node appraise.mjs input.json          print the Thai report
//   node appraise.mjs input.json --json   print the full result
// No network, no AI call, no Make. The AI reads and predicts; the arithmetic is fixed code, so a
// language model can never invent or miscalculate a number. scenario.json holds the same
// rules as Make formulas (build.mjs); test.mjs runs both on the same items and compares them.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { FRACTION, value } from "./pricing.mjs";
import { AUTO_APPRAISAL_MODE, FAKE_WORDS, STAMP } from "./build.mjs";

export const MAX_PRICE_AGE_MIN = 24 * 60, MAX_FUTURE_MIN = 5, MAX_GRAMS = 2000;
const METAL_TH = { gold: "ทอง", silver: "เงิน", platinum: "แพลทินัม", white_gold: "ทองขาว (White Gold)" };
const LEVEL_TH = { high: "สูง", medium: "ปานกลาง", low: "ต่ำ" };
const STATUS_TH = {
  VERIFIED: "ผู้มีสิทธิ์ตรวจทองจริงแล้ว", AI_ESTIMATE: "AI ประเมินเบื้องต้น ยังไม่ยืนยัน", NEEDS_MORE_DATA: "ข้อมูลไม่เพียงพอ",
  PHYSICAL_VERIFICATION_REQUIRED: "ต้องตรวจทองจริง", PRICE_READY: "ข้อมูลราคาของร้านผ่านเงื่อนไข",
};

// ---- reading untrusted input: anything not on a known list counts as missing
const text = (x, max = 60) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (x) => (Array.isArray(x) ? x.map((s) => text(s)).filter(Boolean).slice(0, 4) : []);
const metalOf = (x) => (Object.hasOwn(METAL_TH, x ?? "") ? x : null);
const gradeOf = (x) => (["string", "number"].includes(typeof x) && Object.hasOwn(FRACTION, x) ? String(x) : null);
const levelOf = (x) => (Object.hasOwn(LEVEL_TH, x ?? "") ? x : null);
const gramsOf = (x) => (typeof x === "number" && x > 0 && x < MAX_GRAMS ? x : null);
const GRADE_BY_STAMP = Object.fromEntries(Object.entries(STAMP).flatMap(([grade, marks]) => marks.map((m) => [m, grade])));
const stampKey = (s) => s.replace(/[ .%]/g, "").toUpperCase();
const minutesOld = (at, now) => { const t = typeof at === "string" || at instanceof Date ? new Date(at).getTime() : NaN; return (now.getTime() - t) / 6e4; }; // NaN when missing
const number = (x) => typeof x === "number" && Number.isFinite(x);
const baht = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const when = (at) => { const d = new Date(new Date(at).getTime() + 7 * 36e5).toISOString(); return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)} ${d.slice(11, 16)}`; };

// ---- shop data: same rules as priceRules and policyRules in build.mjs
const FAKE = { test: (x) => FAKE_WORDS.some((w) => String(x).toLowerCase().includes(w)) };
export function priceProblem(p, metal, grade, now) {
  if (!p || !p.metal_type) return "ไม่มีราคาสำหรับโลหะและความบริสุทธิ์นี้";
  if (p.metal_type !== metal || String(p.purity_grade) !== grade) return "ข้อมูลในตารางราคาไม่ตรงกับโลหะหรือเกรดนี้";
  if (p.active !== true) return "ราคานี้ถูกปิดใช้งาน";
  if (p.currency !== "THB") return "สกุลเงินของราคาไม่ใช่บาท";
  if (!text(p.price_source)) return "ราคาไม่มีแหล่งที่มา";
  if (FAKE.test(p.price_source)) return "ราคาเป็นข้อมูลจำลอง ห้ามใช้คำนวณ";
  if (!text(p.approved_by)) return "ราคานี้ร้านยังไม่อนุมัติ";
  const age = minutesOld(p.updated_at, now);
  if (!(age <= MAX_PRICE_AGE_MIN && age >= -MAX_FUTURE_MIN)) return "ราคาหมดอายุ (เกิน 24 ชั่วโมง) หรือเวลาไม่ถูกต้อง";
  const [f, pure, buy] = [p.purity_fraction, p.pure_price_per_gram, p.buy_price_per_gram];
  if (![f, pure, buy].every((n) => number(n) && n > 0) || f > 1 || buy > f * pure) return "ข้อมูลราคาผิดปกติ";
  if (f !== FRACTION[grade]) return "ค่าความบริสุทธิ์ในตารางราคาไม่ตรงกับเกรด";
  return "";
}
export function policyProblem(d, now) {
  if (!d) return "ร้านยังไม่กำหนดนโยบายส่วนหัก (ถ้าไม่หักให้ระบุ 0)";
  if (!text(d.approved_by) || !text(d.source) || FAKE.test(d.source)) return "นโยบายส่วนหักไม่มีแหล่งที่มาหรือผู้อนุมัติ";
  if (!(minutesOld(d.updated_at, now) >= -MAX_FUTURE_MIN)) return "นโยบายส่วนหักไม่มีวันที่ หรือวันที่ไม่ถูกต้อง";
  if (!number(d.fee_percent) || d.fee_percent < 0 || d.fee_percent >= 100 || !number(d.fee_thb) || d.fee_thb < 0) return "ค่าส่วนหักผิดปกติ";
  return "";
}

// Only a complete record by a person on the shop's list, for this very item, counts as verified.
function verificationProblem(v, item_id, verifiers, now) {
  if (!text(item_id) || v.item_id !== item_id) return "ผลตรวจไม่ใช่ของรายการนี้";
  if (!text(v.verified_by) || !Array.isArray(verifiers) || !verifiers.includes(v.verified_by)) return "ผู้ตรวจไม่อยู่ในรายชื่อผู้มีสิทธิ์";
  if (!text(v.method)) return "ไม่ระบุวิธีตรวจ";
  if (!(minutesOld(v.verified_at, now) >= -MAX_FUTURE_MIN)) return "ไม่มีเวลาตรวจ หรือเวลาไม่ถูกต้อง";
  if (!metalOf(v.metal) || !gradeOf(v.grade) || !gramsOf(v.net_weight_grams)) return "ผลตรวจไม่ครบ (โลหะ เกรด น้ำหนักสุทธิ)";
  return "";
}

/** input: { item_id, vision, customer, verification, prices, deductions, verifiers }. `now` is a Date. */
export function appraise(input, now = new Date()) {
  const { item_id, vision, customer, verification, prices, deductions, verifiers } = input ?? {};
  const v = vision && typeof vision === "object" ? vision : null, c = customer ?? {};

  // 1. five separate sources; none is ever copied into another
  const stamp = text(v?.visible_stamp, 40);
  const observed = {
    object_type: text(v?.object_type) || null, metal: metalOf(v?.metal_type), stamp: stamp || null, stamp_grade: GRADE_BY_STAMP[stampKey(stamp)] ?? null,
    condition: ["clear", "partial", "blurry"].includes(v?.visual_condition) ? v.visual_condition : null, condition_notes: list(v?.condition_notes),
    image_confidence: levelOf(v?.confidence), metal_confidence: levelOf(v?.metal_confidence),
  };
  const claimed = { metal: metalOf(c.metal), grade: gradeOf(c.grade), weight_grams: gramsOf(c.weight_grams) };
  const predicted = { grade: gradeOf(v?.purity_estimate?.grade), basis: text(v?.purity_estimate?.basis) || null, confidence: gradeOf(v?.purity_estimate?.grade) ? (stamp && v.purity_estimate.confidence === "medium" ? "medium" : "low") : null };
  const refused = verification ? verificationProblem(verification, item_id, verifiers, now) : "";
  const verified = verification && !refused ? { metal: verification.metal, grade: gradeOf(verification.grade), weight_grams: verification.net_weight_grams, method: text(verification.method), by: text(verification.verified_by), at: verification.verified_at } : null;

  // 2. the values to calculate with, each with its origin. The AI's prediction is never one of them.
  const pick = (...options) => { const [val, from] = options.find(([x]) => x != null) ?? [null, null]; return { value: val, from }; };
  const use = {
    metal: pick([verified?.metal, "พนักงานตรวจยืนยัน"], [observed.metal, "AI อ่านจากภาพ"], [claimed.metal, "ลูกค้าแจ้ง"]),
    grade: pick([verified?.grade, "พนักงานตรวจยืนยัน"], [observed.stamp_grade, "ตราประทับในภาพ"], [claimed.grade, "ลูกค้าแจ้ง"]),
    weight: pick([verified?.weight_grams, "พนักงานชั่งยืนยัน"], [claimed.weight_grams, "ลูกค้าแจ้ง"]),
  };

  // 3. reasoning: what is missing, what disagrees, what only a test of the real item can settle
  const flags = Array.isArray(v?.uncertainties) ? v.uncertainties : [];
  const conflicts = [], hazards = [], missing = [], notes = [];
  const differ = (what, a, b, from, against) => { if (a && b && a !== b) conflicts.push(`${what}ไม่ตรงกัน: ${from} ${a} แต่${against} ${b}`); };
  differ("ชนิดโลหะ", METAL_TH[claimed.metal], METAL_TH[observed.metal], "ลูกค้าแจ้ง", "ภาพเป็น");
  differ("ความบริสุทธิ์", claimed.grade, observed.stamp_grade, "ลูกค้าแจ้ง", "ตราเป็น");
  differ("ความบริสุทธิ์", predicted.grade, observed.stamp_grade, "AI คาดการณ์", "ตราเป็น");
  differ("ความบริสุทธิ์", gradeOf(v?.purity_grade), observed.stamp_grade, "AI อ่านเกรดเป็น", "ตราเป็น");
  if (stamp && !observed.stamp_grade) hazards.push(`ตราที่อ่านได้ (${stamp}) ไม่ตรงกับเกรดที่รู้จัก`); // never fall back to the customer's word
  if (flags.includes("possible_plating") || /GP|GF|GE|PLATED/.test(stampKey(stamp))) hazards.push("อาจเป็นงานชุบหรือหุ้ม");
  if (flags.includes("non_metal_parts")) hazards.push("มีหินหรือส่วนที่ไม่ใช่โลหะ ต้องชั่งน้ำหนักโลหะสุทธิ");
  if (c.doubt === true) hazards.push("ลูกค้าแจ้งว่ามีงานชุบ อัญมณี หรืออาจไม่แท้");
  if (!verified) {
    if (!v) missing.push("ผลอ่านภาพ");
    if (v && (observed.condition === "blurry" || !observed.condition)) missing.push("ภาพที่ชัด");
    if (flags.includes("multiple_items")) missing.push("ภาพของชิ้นเดียว (มีหลายชิ้นในภาพ)");
    if (v && observed.condition !== "blurry" && [observed.image_confidence, observed.metal_confidence].some((x) => !x || x === "low")) missing.push("ภาพที่อ่านได้มั่นใจกว่านี้");
  }
  if (!use.metal.value) missing.push("ชนิดโลหะ");
  if (!use.grade.value) missing.push("ความบริสุทธิ์ (ตราที่อ่านได้ หรือผลตรวจ)");
  if (!use.weight.value) missing.push("น้ำหนักเป็นกรัม (มากกว่า 0 น้อยกว่า 2000)");
  if (refused) notes.push(`ไม่รับผลตรวจที่แนบมา: ${refused}`);
  if (verified && (conflicts.length || hazards.length)) notes.push("ใช้ค่าที่พนักงานตรวจจริงแทนข้อมูลที่ขัดแย้งหรือมีข้อสงสัย");

  // 4. price, only from the shop's approved, current data
  const known = use.metal.value && use.grade.value;
  const price = known && prices && Object.hasOwn(prices, `${use.metal.value}:${use.grade.value}`) ? prices[`${use.metal.value}:${use.grade.value}`] : null;
  const badPrice = known ? priceProblem(price, use.metal.value, use.grade.value, now) : "", badPolicy = policyProblem(deductions, now);
  const priceReady = Boolean(known) && !badPrice && !badPolicy;
  if (badPrice) missing.push(`ราคาที่ใช้ได้: ${badPrice}`);
  if (badPolicy) missing.push(`นโยบายส่วนหัก: ${badPolicy}`);
  const blocked = !verified && (conflicts.length > 0 || hazards.length > 0);
  let calculation = null;
  if (!missing.length && !blocked && priceReady) {
    const { metalValue, estimate, spread } = value({ grams: use.weight.value, purityFraction: price.purity_fraction, purePerGram: price.pure_price_per_gram, buyPerGram: price.buy_price_per_gram });
    const fee = cents((estimate * deductions.fee_percent) / 100), offer = cents(estimate - fee - deductions.fee_thb);
    if (offer > 0) calculation = { grams: use.weight.value, fraction: price.purity_fraction, pure_per_gram: price.pure_price_per_gram, buy_per_gram: price.buy_price_per_gram, metal_value: metalValue, spread, buy_value: estimate, fee_percent: deductions.fee_percent, fee_percent_thb: fee, fee_thb: deductions.fee_thb, offer };
    else { missing.push("มูลค่าหลังหักส่วนหักไม่เหลือเป็นบวก ให้พนักงานพิจารณา"); }
  }

  // 5. status. VERIFIED comes from the staff record alone; nothing computed here can set it.
  const status = blocked ? "PHYSICAL_VERIFICATION_REQUIRED" : !calculation ? "NEEDS_MORE_DATA" : verified ? "VERIFIED" : "AI_ESTIMATE";
  const statuses = [...new Set([status, ...(missing.length ? ["NEEDS_MORE_DATA"] : []), verified ? "VERIFIED" : "PHYSICAL_VERIFICATION_REQUIRED", ...(priceReady ? ["PRICE_READY"] : [])])];
  const confidence = verified ? "verified" : !calculation ? null
    : use.grade.from === "ลูกค้าแจ้ง" || use.metal.from === "ลูกค้าแจ้ง" ? "low"
    : observed.condition === "clear" && observed.image_confidence === "high" && observed.metal_confidence === "high" ? "high" : "medium";
  const checks = [...new Set([...conflicts, ...hazards, ...list(v?.check_points), ...(verified ? [] : ["ทดสอบความบริสุทธิ์ของชิ้นงานจริง", "ชั่งน้ำหนักจริง"])])];
  return {
    item_id: text(item_id) || null, status, statuses, confidence, evidence: { observed, claimed, predicted, verified, missing }, use, conflicts, hazards, checks, notes, calculation,
    price: priceReady ? { source: text(price.price_source), approved_by: text(price.approved_by), updated_at: price.updated_at, policy_source: text(deductions.source), policy_approved_by: text(deductions.approved_by) } : null,
    auto_appraisal_mode: AUTO_APPRAISAL_MODE, customer_delivery: "BLOCKED", // this engine has no way to message a customer
    appraised_at: now.toISOString(),
  };
}

export function report(a) {
  const { observed: o, claimed: c, predicted: p, verified: s, missing } = a.evidence, k = a.calculation;
  const none = "ไม่มีข้อมูล", lvl = (x) => LEVEL_TH[x] ?? none, bullets = (xs) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- ไม่มี");
  const g = (x) => (x ? `${x} กรัม` : none), pct = (x) => (x ? `${x} (${cents(FRACTION[x] * 100)}%)` : none), used = (u, f) => (u.value ? `${f(u.value)} [ที่มา: ${u.from}]` : none);
  const final = a.status === "VERIFIED";
  return `KAI RICHY AI GOLD APPRAISAL
================================
สถานะ: ${a.status} (${STATUS_TH[a.status]})
สถานะทั้งหมด: ${a.statuses.join(", ")}
รายการ: ${a.item_id ?? none}
[รายละเอียดสินค้า]
ประเภท: ${o.object_type ?? none}
สภาพที่เห็น: ${o.condition_notes.join(", ") || none}
[ผลวิเคราะห์จากภาพ]
โลหะที่ AI เห็น: ${METAL_TH[o.metal] ?? none}
ตราประทับที่อ่านได้: ${o.stamp ?? "อ่านไม่พบ"}
ความบริสุทธิ์ที่ AI คาดการณ์: ${p.grade ? `${pct(p.grade)} ความมั่นใจ${lvl(p.confidence)}${p.basis ? ` จาก${p.basis}` : ""}` : none}
(เป็นการคาดการณ์จากภาพ ไม่ใช่ผลตรวจ และไม่ใช้คำนวณราคา)
[ลูกค้าแจ้ง]
โลหะ: ${METAL_TH[c.metal] ?? none} | ความบริสุทธิ์: ${pct(c.grade)} | น้ำหนัก: ${g(c.weight_grams)}
[พนักงานตรวจยืนยัน]
${s ? `โลหะ: ${METAL_TH[s.metal]} | ความบริสุทธิ์: ${pct(s.grade)} | น้ำหนักสุทธิ: ${g(s.weight_grams)}\nวิธีตรวจ: ${s.method} | ผู้ตรวจ: ${s.by} | เวลา: ${when(s.at)}` : "ยังไม่มีผลตรวจจริง"}
[ค่าที่ใช้คำนวณ]
โลหะ: ${used(a.use.metal, (x) => METAL_TH[x])}
ความบริสุทธิ์: ${used(a.use.grade, pct)}${a.use.grade.value && !s ? " ยังไม่ยืนยัน" : ""}
น้ำหนัก: ${used(a.use.weight, g)}
[ระดับความมั่นใจ]
การอ่านภาพ: ${lvl(o.image_confidence)} | การจำแนกโลหะ: ${lvl(o.metal_confidence)}
ผลประเมินรวม: ${a.confidence === "verified" ? "ยืนยันด้วยผลตรวจจริง" : lvl(a.confidence)}
[ราคาประเมิน]
${k ? `${final ? "ราคาเสนอซื้อจากผลตรวจจริง" : "ราคาเสนอซื้อโดยประมาณ (เบื้องต้น ยังไม่ยืนยัน)"}: ${baht(k.offer)} บาท` : "ราคาเสนอซื้อ: ไม่คำนวณ"}
[วิธีคำนวณ]
${k ? `1. มูลค่าเนื้อโลหะ = น้ำหนัก × ความบริสุทธิ์ × ราคาเนื้อบริสุทธิ์
   ${k.grams} × ${k.fraction} × ${baht(k.pure_per_gram)} = ${baht(k.metal_value)} บาท
2. มูลค่ารับซื้อ = น้ำหนัก × ราคารับซื้อต่อกรัมของเกรดนี้
   ${k.grams} × ${baht(k.buy_per_gram)} = ${baht(k.buy_value)} บาท (ส่วนต่างร้าน ${baht(k.spread)} บาท)
3. ราคาเสนอซื้อ = มูลค่ารับซื้อ − ส่วนหัก ${k.fee_percent}% − ค่าใช้จ่ายคงที่
   ${baht(k.buy_value)} − ${baht(k.fee_percent_thb)} − ${baht(k.fee_thb)} = ${baht(k.offer)} บาท
ที่มาราคา: ${a.price.source} | อนุมัติโดย: ${a.price.approved_by} | เวลา: ${when(a.price.updated_at)}
ที่มาส่วนหัก: ${a.price.policy_source} | อนุมัติโดย: ${a.price.policy_approved_by}` : "ไม่คำนวณ เพราะข้อมูลไม่ผ่านเงื่อนไข"}
[ข้อมูลที่ยังขาด]
${bullets(missing)}
[ต้องตรวจเพิ่ม]
${bullets(a.checks)}
[หมายเหตุ]
${a.notes.map((x) => `- ${x}\n`).join("")}- การส่งราคาให้ลูกค้า: ${a.customer_delivery} (รายงานภายในเท่านั้น)
- ภาพถ่ายยืนยันเปอร์เซ็นต์โลหะไม่ได้
================================`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.argv[2]) { console.error("usage: node appraise.mjs input.json [--json]"); process.exit(2); }
  const a = appraise(JSON.parse(readFileSync(process.argv[2], "utf8")));
  console.log(process.argv.includes("--json") ? JSON.stringify(a, null, 2) : report(a));
}
