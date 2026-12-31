// Offline tests: node test.mjs   (no network, no credits, prices below are made up for tests)
import { readFileSync } from "node:fs";
import nodeTest from "node:test";
import assert from "node:assert/strict";
import { World, SECRETS, RUN_SETTINGS } from "./simulate.mjs";
import { install } from "./install.mjs";
import { FRACTION, value } from "./pricing.mjs";
import { AI_CEILING, AI_EXPECTED_THB, AI_MAX_PRICE, AI_RESERVE_THB, AI_USD, MODELS, THB_PER_USD, AUTO_APPRAISAL_MODE, PURITY_STATUS } from "./build.mjs";
import { appraise } from "./appraise.mjs";
import { approvalProblem } from "./seal.mjs";
import { createHash, createHmac } from "node:crypto";

const NOW = new Date("2026-12-28T04:00:00Z");
const PURE = { gold: 1000, silver: 10, platinum: 500, white_gold: 1000 };
const price = (metal, grade, over = {}) => ({ metal_type: metal, purity_grade: String(grade), purity_fraction: FRACTION[grade], pure_price_per_gram: PURE[metal], buy_price_per_gram: PURE[metal] * FRACTION[grade] * 0.9, currency: "THB", price_source: "SHOP LIST", approved_by: "owner", updated_at: NOW, active: true, ...over });
const PRICES = Object.fromEntries([["gold", 965], ["gold", 750], ["silver", 925], ["silver", 999], ["platinum", 950], ["white_gold", 750]].map(([m, g]) => [`${m}:${g}`, price(m, g)]));
const seen = (metal_type, visible_stamp, over = {}) => ({ object_type: "ring", visual_material: "metal", metal_type, visible_stamp, purity_grade: "unknown", purity_verified: false, visual_condition: "clear", confidence: "high", metal_confidence: "high", uncertainties: [], recommended_next_step: "", ...over });
const AUTO = "AUTO_APPRAISAL_MODE", PILOT = "PILOT_MODE";
// ==== TWO GROUPS, NEVER TO BE ADDED UP ====
// [SHIPPED]  scenario.json exactly as delivered: purity UNCONFIRMED, AUTO=false. Only these describe the delivered system.
// [UNLOCKED] a COPY in memory with both locks opened, to exercise the approval and price gates behind them.
//            A pass here says nothing about what the delivered system does: it never offers a price.
//   node --test-name-pattern='^\[SHIPPED\]' test.mjs      node --test-name-pattern='^\[UNLOCKED\]' test.mjs
let group;
const inGroup = (g) => (name, fn) => nodeTest(`[${g}] ${name}`, (t) => { group = g; return fn(t); });
const locked = inGroup("SHIPPED"), unlocked = inGroup("UNLOCKED");
const both = (name, fn) => { locked(name, fn); unlocked(name, fn); }; // refusals that must hold with and without the locks
const LOCKS = { purity_status: "CONFIRMED", auto_enabled: "true" };
const open = (scenario, names = Object.keys(LOCKS)) => {
  assert.equal(group, "UNLOCKED", "a [SHIPPED] test may not open a lock");
  const copy = structuredClone(scenario);
  for (const v of copy.modules.find((m) => m.id === 6).config.mapper.variables) if (names.includes(v.name)) v.value = LOCKS[v.name];
  return copy;
};
const world = (vision, opt = {}) => Object.assign(new World({ mode: AUTO, prices: PRICES, ...(group === "UNLOCKED" ? { scenario: open(new World().scenario) } : {}), ...opt }), { vision });
const shipped = (vision, opt = {}) => { assert.equal(group, "SHIPPED"); return Object.assign(new World({ mode: PILOT, prices: PRICES, ...opt }), { vision }); };
const UNSURE = "ยืนยันไม่ได้ว่าราคาถึงลูกค้า กรุณาตรวจในกล่องข้อความเพจก่อนส่งเอง"; // the owner's words
const quoted = (w, id = "A") => w.sent.filter((m) => m.to === id && /\d บาท/.test(m.text));
const noPrice = (w) => assert.equal(quoted(w).length, 0, "customer must not see a price");
const ask = (w, text = "10 กรัม") => { w.photo("A"); w.text("A", text); return w; };

// ---- the scenario file exactly as shipped: purity UNCONFIRMED, AUTO locked (owner's cases of 2026-12-28)
const line = (text, name) => text.split("\n").find((l) => l.startsWith(`${name}: `))?.slice(name.length + 2);
const isBlocked = (w, name = "") => {
  const r = w.staff.at(-1);
  assert.equal(line(r, "ความพร้อมในการเสนอราคา"), "NOT_READY", name); assert.equal(line(r, "การส่งราคาให้ลูกค้า"), "BLOCKED", name);
  assert.equal(w.buttons.length, 0, name); assert.equal(w.state("A").offer_price, undefined, name); assert.equal(w.state("A").offer_text, undefined, name);
  for (const h of w.history()) { assert.equal(h.estimated_value, undefined, name); assert.equal(h.metal_value, undefined, name); }
  noPrice(w);
};
const isReport = (w, name) => { isBlocked(w, name); assert.equal(line(w.staff.at(-1), "ราคาเสนอซื้อจริง"), "NOT_AVAILABLE", name); assert.match(w.staff.at(-1), /\nสถานะ: WAITING_FOR_HUMAN_REVIEW\n/, name); };
const mockPrice = (over = {}) => ({ "gold:750": price("gold", 750, { price_source: "MOCK - TEST DATA", approved_by: undefined, ...over }) });

// an item as staff would find it if it had been priced: used to attack the approval step of the shipped file
const forge = (w, purity_status) => { Object.assign(w.state("A"), { status: "awaiting_approval", offer_id: "abc", offer_metal: "gold", offer_grade: "750", offer_price: PRICES["gold:750"].buy_price_per_gram, offer_text: "6,750.00 บาท", offer_price_record: RECORD, purity_status }); };
const RECORD = `gold|750|0.75|1000|675|THB|SHOP LIST|owner|${NOW.getTime() / 1000}`;
const isOffered = (w, yes) => { assert.equal(w.buttons.length, yes ? 1 : 0); assert.equal(w.state("A").offer_text !== undefined, yes); noPrice(w); };
locked("T01 stamp 750 is read, purity stays UNCONFIRMED", () => {
  for (const stamp of ["750", "18K", "AU750"]) {
    const w = ask(shipped(seen("gold", stamp))), r = w.staff[0], [h] = w.history();
    assert.equal(line(r, "ตราประทับที่อ่านได้"), stamp); assert.equal(line(r, "ความบริสุทธิ์"), "UNCONFIRMED"); assert.match(r, /\nสถานะ: รอพนักงานตรวจสอบ\n/);
    assert.equal(h.purity_status, "UNCONFIRMED"); assert.equal(h.purity_verified, false); assert.doesNotMatch(r, /18K \(750\)|75%/); isReport(w, stamp);
  }
});
locked("T02 without confirmed purity no offer is created, stored or shown", () => {
  for (const [m, s] of [["gold", "96.5"], ["gold", "750"], ["silver", "925"], ["silver", "999"], ["platinum", "PT950"], ["white_gold", "750"]]) {
    const w = ask(shipped(seen(m, s))); assert.match(w.history()[0].status_reason, /ยังไม่ยืนยันความบริสุทธิ์/); isReport(w, `${m} ${s}`); assert.equal(w.state("A").status, "staff_review");
  }
});
locked("T03 a mock price is labelled as test data and is never the offer", () => {
  const w = ask(shipped(seen("gold", "750"), { prices: mockPrice() })), r = w.staff[0];
  assert.equal(line(r, "ประเภทข้อความ"), "รายงานทดสอบ");
  for (const f of ["แหล่งราคา", "ราคาอ้างอิง"]) assert.match(line(r, f), /\[MOCK ข้อมูลทดสอบ ไม่ใช่ราคาจริง\]$/);
  assert.equal(line(r, "เวลาที่อ้างอิง"), "28/12/2026 11:00"); isReport(w);
  isReport(ask(shipped(seen("gold", "750"), { prices: mockPrice({ approved_by: "owner" }) })), "approved by mistake");
});
locked("T04 high image confidence does not make the item ready; each confidence is shown separately", () => {
  const show = (stamp, over) => { const w = ask(shipped(seen("gold", stamp, over))); isReport(w, JSON.stringify(over)); return [line(w.staff[0], "ความมั่นใจในการอ่านภาพ"), line(w.staff[0], "ความมั่นใจในการจำแนกโลหะ")]; };
  assert.deepEqual(show("750", {}), ["สูง", "สูง"]);
  assert.deepEqual(show("750", { metal_confidence: "medium" }), ["สูง", "ปานกลาง"]);
  assert.deepEqual(show("750", { confidence: undefined, metal_confidence: undefined }), ["ไม่มีข้อมูล", "ไม่มีข้อมูล"]);
  assert.deepEqual(show("750", { confidence: "95%", metal_confidence: "sure" }), ["ไม่มีข้อมูล", "ไม่มีข้อมูล"]);
  assert.deepEqual(show("750", { visual_condition: "blurry" }), ["ปานกลาง", "สูง"]);
  const w = ask(shipped(seen("gold", ""))); w.text("A", "ทอง 18K"); assert.equal(line(w.staff[0], "ความมั่นใจในการจำแนกโลหะ"), "ต่ำ", "no stamp: never high"); isReport(w);
  const u = ask(shipped(seen("unknown", ""))); u.text("A", "ทอง 18K"); assert.equal(line(u.staff[0], "ความมั่นใจในการจำแนกโลหะ"), "ไม่มีข้อมูล"); isReport(u);
});
locked("T05 missing or invalid weight: nothing is calculated and staff see BLOCKED", () => {
  for (const t of ["0 กรัม", "-5 กรัม", "2000 กรัม", "abc", "1 บาท"]) {
    const w = shipped(seen("gold", "750")); w.photo("A"); w.text("A", t); w.text("A", t);
    assert.equal(w.visionCalls.length, 0, t); assert.equal(w.history().length, 0, t); isBlocked(w, t);
  }
});
both("T05b a damaged saved weight never gives a price", () => {
  for (const bad of [undefined, 0, -1, 2000]) {
    const w = ask(world(seen("gold", ""), { mode: PILOT })); w.state("A").weight_grams = bad; w.text("A", "ทอง 18K");
    assert.equal(w.history()[0].status_reason, "น้ำหนักไม่ครบหรือไม่ถูกต้อง"); assert.equal(line(w.staff.at(-1), "น้ำหนัก"), "ไม่มีข้อมูล");
    if (group === "SHIPPED") isReport(w, String(bad)); else isOffered(w, false);
  }
});
both("T06 an expired reference price is not used or shown", () => {
  {
    const w = ask(world(seen("gold", "750"), { mode: PILOT, prices: { "gold:750": price("gold", 750, { updated_at: new Date("2026-12-26T00:00:00Z") }) } }));
    assert.match(w.history()[0].status_reason, /ไม่เป็นปัจจุบัน/); assert.equal(line(w.staff[0], "ราคาอ้างอิง"), "ไม่มีข้อมูล (ราคาหมดอายุ)");
    if (group === "SHIPPED") isReport(w); else isOffered(w, false);
  }
});
locked("T07a no price row: price lines say there is no data", () => {
  const w = ask(shipped(seen("gold", "750"), { prices: {} })), r = w.staff[0];
  for (const f of ["แหล่งราคา", "เวลาที่อ้างอิง", "ราคาอ้างอิง"]) assert.equal(line(r, f), "ไม่มีข้อมูล");
  assert.equal(w.history()[0].status_reason, "ไม่มีราคาสำหรับโลหะและความบริสุทธิ์นี้"); isReport(w);
});
locked("T07b unknown metal, no stamp, no object type: each is reported as unknown", () => {
  const w = ask(shipped(seen("unknown", "", { object_type: "" }))); w.text("A", "ไม่ทราบ");
  assert.equal(line(w.staff[0], "ประเภทโลหะที่คาดการณ์"), "ไม่ทราบ"); assert.equal(line(w.staff[0], "ตราประทับที่อ่านได้"), "อ่านไม่พบ"); assert.equal(line(w.staff[0], "ประเภทเครื่องประดับ"), "ไม่ระบุ");
  assert.equal(w.history()[0].status_reason, "ไม่ทราบชนิดโลหะ"); isReport(w);
});
locked("T07c a price the shop has not approved is not shown", () => {
  const w = ask(shipped(seen("gold", "750"), { prices: { "gold:750": price("gold", 750, { approved_by: "" }) } }));
  assert.equal(line(w.staff[0], "ราคาอ้างอิง"), "ไม่มีข้อมูล"); assert.equal(w.history()[0].status_reason, "ราคานี้ร้านยังไม่อนุมัติ"); isReport(w);
});
locked("T08 the Telegram report has the owner's exact layout and says BLOCKED", () => {
  const w = ask(shipped(seen("gold", "750", { object_type: "แหวน" }), { prices: mockPrice() }), "5.25 กรัม");
  assert.equal(w.staff[0].split("\n\nKAI RICHY AI GOLD APPRAISAL\n")[0], `KAI RICHY PRECIOUS METAL AI
================================
[สถานะระบบ]
โหมด: PILOT_MODE
ประเภทข้อความ: รายงานทดสอบ
PSID: A
[ข้อมูลจากภาพและข้อความ]
ประเภทเครื่องประดับ: แหวน
ประเภทโลหะที่คาดการณ์: ทอง
น้ำหนัก: 5.25 กรัม
ตราประทับที่อ่านได้: 750
[ผลการตรวจสอบความบริสุทธิ์]
ความบริสุทธิ์: UNCONFIRMED
สถานะ: รอพนักงานตรวจสอบ
หมายเหตุ: ตราประทับที่อ่านได้ไม่ใช่หลักฐานยืนยันความบริสุทธิ์
[ความมั่นใจ]
ความมั่นใจในการอ่านภาพ: สูง
ความมั่นใจในการจำแนกโลหะ: สูง
ความพร้อมในการเสนอราคา: NOT_READY
[ข้อมูลราคา]
แหล่งราคา: MOCK - TEST DATA [MOCK ข้อมูลทดสอบ ไม่ใช่ราคาจริง]
เวลาที่อ้างอิง: 28/12/2026 11:00
ราคาอ้างอิง: 1,000.00 บาท/กรัม (เนื้อโลหะบริสุทธิ์ 100%) [MOCK ข้อมูลทดสอบ ไม่ใช่ราคาจริง]
ราคาเสนอซื้อจริง: NOT_AVAILABLE
[การดำเนินการ]
สถานะ: WAITING_FOR_HUMAN_REVIEW
การส่งราคาให้ลูกค้า: BLOCKED
[หมายเหตุ]
ข้อมูลนี้เป็นการวิเคราะห์เบื้องต้น ไม่ใช่การรับรองความบริสุทธิ์
ต้องผ่านการตรวจสอบและอนุมัติจากพนักงานก่อนเสนอราคา
================================`);
});
locked("T09 no price is sent while purity is UNCONFIRMED, in any mode and even if a button press is forged", () => {
  for (const mode of [PILOT, AUTO, undefined]) {
    const w = ask(shipped(seen("gold", "750"), { mode, cap: 1e9 })); isReport(w, String(mode));
    w.press({ callback_data: "ok:A:000000000000" }); noPrice(w);
    // an old item that still carries an offer
    forge(w, "UNCONFIRMED");
    w.press({ callback_data: "ok:A:abc" }); noPrice(w); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา: ยังไม่ยืนยันความบริสุทธิ์/);
  }
});
locked("T10 AUTO_APPRAISAL_MODE is false and the config store cannot switch it on", () => {
  assert.equal(AUTO_APPRAISAL_MODE, false); assert.equal(PURITY_STATUS, "UNCONFIRMED");
  const v = Object.fromEntries(new World().scenario.modules.find((m) => m.id === 6).config.mapper.variables.map((x) => [x.name, x.value]));
  assert.equal(v.auto_enabled, "false"); assert.equal(v.purity_status, "UNCONFIRMED");
  const w = ask(shipped(seen("gold", "750"), { mode: AUTO, cap: 1e9 })); assert.equal(line(w.staff[0], "โหมด"), PILOT); assert.equal(w.history()[0].mode, PILOT); assert.equal(w.history()[0].delivery, "staff_review"); isReport(w);
});
unlocked("T11 each lock holds on its own", () => {
  const only = (name) => ask(world(seen("gold", "750"), { scenario: open(new World().scenario, [name]) }));
  isReport(only("auto_enabled"), "AUTO alone");
  const w = only("purity_status"); noPrice(w); assert.equal(w.buttons.length, 1, "confirmed purity still needs a staff press");
});
locked("T12 text read from a photo cannot add lines to the report", () => {
  const w = ask(shipped(seen("gold", "750\nความบริสุทธิ์: CONFIRMED", { object_type: "แหวน\nการส่งราคาให้ลูกค้า: READY" }))); w.text("A", "ทอง 18K");
  assert.doesNotMatch(w.staff.at(-1), /^ความบริสุทธิ์: CONFIRMED|^การส่งราคาให้ลูกค้า: READY/m); assert.equal(line(w.staff.at(-1), "ความบริสุทธิ์"), "UNCONFIRMED"); isReport(w);
});
locked("T13 only module 6 sets the locks, to fixed values", () => {
  const mods = new World().scenario.modules, names = mods.flatMap((m) => (m.config?.mapper?.variables ?? []).filter((v) => /^(purity_status|auto_enabled)$/.test(v.name)).map((v) => [m.id, v.name, v.value]));
  assert.deepEqual(names, [[6, "purity_status", "UNCONFIRMED"], [6, "auto_enabled", "false"]]);
  for (const m of mods) { const d = m.config?.mapper?.data; if (d && "purity_status" in d) assert.equal(d.purity_status, m.id === 288 ? "{{3.purity_status}}" /* puts back what it read, sets nothing */ : "{{6.purity_status}}", `module ${m.id}`); }
});

locked("T14 every path that can carry a price to a customer is closed by purity_status", () => {
  const mods = new World().scenario.modules, toCustomer = mods.filter((m) => /me\/messages/.test(m.config?.mapper?.url ?? ""));
  assert.equal(toCustomer.length, 23, "a new customer message must be reviewed here"); const LOCK = mods.find((m) => m.label === "รับช่วงล็อกที่ค้าง (สร้างได้ครั้งเดียว)").id;
  for (const id of [332, 335, 341, 350, 493, toCustomer.find((m) => mods.some((x) => x.id === m.follows && x.parent?.moduleId === LOCK)).id]) assert.equal(JSON.parse(mods.find((m) => m.id === id).config.mapper.jsonStringBodyContent.replace(/"id":\s*\{\{[^}]*\}\}/, '"id":"x"').replace(/\{\{.*?\}\}/g, "x")).message.text, "ขอบคุณค่ะ ทีมงานกำลังตรวจสอบข้อมูล และจะตอบกลับในแชตนี้นะคะ ราคาที่แน่นอนต้องตรวจชิ้นงานจริงที่สาขาค่ะ"); // added with the queue: the fixed "staff will check" text
  const carries = toCustomer.filter((m) => /quote|offer_|estimate|metal_value|price|formatNumber/.test(m.config.mapper.jsonStringBodyContent)).map((m) => m.id);
  assert.deepEqual(carries, [50, 70, 278]);
  for (const id of [50, 70]) for (const all of mods.find((m) => m.id === id).filter.conditions) {
    assert.ok(all.some((c) => c.a === "{{6.purity_status}}" && c.o === "text:equal" && c.b === "CONFIRMED"), `module ${id}`);
    assert.ok(all.some((c) => c.a === "{{6.auto_enabled}}" && c.o === "text:equal" && c.b === "true"), `module ${id}`);
  }
  assert.equal(mods.find((m) => m.id === 278).follows, 281); { const once = mods.find((m) => m.id === mods.find((x) => x.id === 281).follows); assert.equal(once.follows, 276); assert.equal(once.config.mapper.overwrite, false); assert.match(once.config.mapper.key, /offer_id/); } // 276 is the only way in; its gate is tried in T09 and T15
  const gate = mods.find((m) => m.id === 276).filter.conditions; assert.equal(gate.length, 1); assert.match(gate[0][0].a, /if\(ifempty\(265\.purity_status; ""\) != "CONFIRMED"; "/); assert.deepEqual([gate[0][0].o, gate[0][0].b], ["text:equal", ""]);
});
locked("T15 many combinations of mode, cap, photo, price and forged approval: no price ever leaves", () => {
  let runs = 0;
  for (const mode of [PILOT, AUTO]) for (const cap of [0, 1e9]) for (const [metal, stamp, text] of [["gold", "750"], ["gold", "96.5"], ["silver", "925"], ["platinum", "PT950"], ["white_gold", "750"], ["gold", "", "ทอง 18K"], ["unknown", "", "ทอง 96.5%"]])
    for (const status of ["UNCONFIRMED", "", undefined, "confirmed", "CONFIRMED "]) {
      const w = ask(shipped(seen(metal, stamp), { mode, cap })); if (text) w.text("A", text);
      isReport(w); forge(w, status); w.press({ callback_data: "ok:A:abc" }); noPrice(w);
      assert.ok(w.sent.every((m) => !m.text.includes("6,750")), "offer text must not leave"); runs++;
    }
  assert.equal(runs, 140);
});

// ---- the owner's required cases, with both locks open and AUTO on
for (const [name, metal, stamp, grade] of [["Gold 96.5%", "gold", "96.5", 965], ["Gold 18K", "gold", "18K", 750], ["Silver 925", "silver", "925", 925], ["Silver 999", "silver", "999", 999], ["Platinum 950", "platinum", "PT950", 950], ["White Gold 18K", "white_gold", "750", 750]]) {
  unlocked(`${name}: calculated from weight and price table`, () => {
    const w = ask(world(seen(metal, stamp)));
    const p = PRICES[`${metal}:${grade}`];
    const want = value({ grams: 10, purityFraction: p.purity_fraction, purePerGram: p.pure_price_per_gram, buyPerGram: p.buy_price_per_gram });
    const [h] = w.history();
    assert.equal(h.estimated_value, want.estimate); assert.equal(h.metal_value, want.metalValue);
    assert.equal(h.purity_verified, true); assert.equal(h.purity_status, "CONFIRMED"); assert.equal(h.delivery, "auto");
    assert.equal(quoted(w).length, 1);
    assert.match(quoted(w)[0].text, /ความบริสุทธิ์: พนักงานตรวจสอบแล้ว/); assert.match(quoted(w)[0].text, /ไม่ใช่ใบเสนอราคา/);
    assert.equal(w.state("A").status, "done");
  });
}

both("Gold without stamp: asks, then goes to staff because purity is only the customer's word", () => {
  const w = ask(world(seen("gold", "")));
  assert.equal(w.state("A").status, "waiting_purity"); assert.equal(w.history().length, 0);
  w.text("A", "ทอง 96.5%");
  assert.equal(w.visionCalls.length, 1, "vision is not called again");
  const [h] = w.history();
  assert.equal(h.purity_source, "customer"); assert.equal(h.purity_grade, "965"); assert.equal(h.delivery, "staff_review"); noPrice(w);
});
both("no stamp and customer does not know: no price anywhere", () => {
  const w = ask(world(seen("unknown", ""))); w.text("A", "ไม่ทราบ");
  const [h] = w.history();
  assert.equal(h.valuation_status, "insufficient_data"); assert.equal(h.estimated_value, undefined);
  assert.equal(h.status_reason, "ไม่ทราบชนิดโลหะ"); assert.match(w.staff.at(-1), /ราคาเสนอซื้อจริง: NOT_AVAILABLE/); assert.match(w.staff.at(-1), /การส่งราคาให้ลูกค้า: BLOCKED\n/); noPrice(w);
});
locked("missing weight: no AI call until weight is known; second bad answer goes to staff", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.text("A", "ทอง 18K ค่ะ");
  assert.equal(w.visionCalls.length, 0); assert.match(w.sent.at(-1).text, /รบกวนแจ้งน้ำหนักเป็นตัวเลข/);
  w.text("A", "สวยไหม");
  assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); assert.equal(w.visionCalls.length, 0); noPrice(w);
});
locked("invalid weights are refused, valid forms are read", () => {
  for (const t of ["0 กรัม", "-5 กรัม", "2000 กรัม", "1 บาท", "abc", "1.2.3 กรัม", "96.5", "5,25 กรัม", "."]) {
    const w = world(seen("gold", "18K")); w.photo("A"); w.text("A", t);
    assert.equal(w.visionCalls.length, 0, t); assert.equal(w.state("A").status, "waiting_weight", t);
  }
  for (const [t, g] of [["5.25", 5.25], ["หนัก 5.25 กรัม ทอง 18K", 5.25], ["5.25g", 5.25], ["5.25 grams", 5.25], ["ทอง 18K 5.25 กรัม", 5.25], ["925 กรัม", 925], ["หนัก5.25กรัม", 5.25], ["750 กรัม ทอง", 750]]) {
    const w = ask(world(seen("gold", "18K")), t); assert.equal(w.history()[0]?.weight_grams, g, t);
  }
});
both("image failures and doubts never produce a price", () => {
  for (const [over, reason] of [[{ visual_condition: "blurry" }, "ภาพไม่ชัด"], [{ uncertainties: ["multiple_items"] }, "มีหลายชิ้นในภาพ"], [{ uncertainties: ["possible_plating"] }, "อาจเป็นงานชุบ"], [{ uncertainties: ["non_metal_parts"] }, "มีหิน"], [{ confidence: "low" }, "ความมั่นใจ"], [{ metal_confidence: "low" }, "ความมั่นใจ"], [{ metal_confidence: undefined }, "ความมั่นใจ"]]) {
    const w = ask(world(seen("gold", "18K", over))); const [h] = w.history();
    assert.match(h.status_reason, new RegExp(reason)); assert.equal(h.estimated_value, undefined); assert.equal(w.staff.length, 1); noPrice(w);
  }
});
unlocked("medium confidence is good enough for staff, not for an automatic price", () => {
  for (const over of [{ confidence: "medium" }, { metal_confidence: "medium" }]) {
    const w = ask(world(seen("gold", "18K", over)));
    assert.equal(w.history()[0].valuation_status, "preliminary"); assert.equal(w.history()[0].delivery, "staff_review"); noPrice(w);
  }
});
both("customer statement that contradicts the stamp: no price", () => {
  const w = ask(world(seen("gold", "18K")), "10 กรัม ทอง 96.5%");
  assert.match(w.history()[0].status_reason, /ไม่ตรงกับตราประทับ/); noPrice(w);
  for (const t of ["ทอง 96.5% 10 กรัม", "เงินแท้ 10 กรัม"]) assert.match(ask(world(seen("gold", "18K")), t).history()[0].status_reason, /ไม่ตรงกับตราประทับ/, t);
});
unlocked("a weight that looks like a stamp is not a contradiction", () => { assert.equal(quoted(ask(world(seen("silver", "S925")), "750 กรัม เงินแท้")).length, 1); });
both("customer mentions plating, stones or fakes: never an automatic price", () => {
  for (const t of ["10 กรัม ชุบทอง 18K", "10 กรัม มีเพชร", "10 กรัม ทองปลอม", "10 กรัม ฝังพลอย"]) { const w = ask(world(seen("gold", "18K")), t); assert.match(w.history()[0].status_reason, /ลูกค้าแจ้งว่า/, t); noPrice(w); }
});
locked("two weights in one message: asks again instead of picking one", () => {
  const w = ask(world(seen("gold", "18K")), "วงแรก 10 กรัม วงสอง 5 กรัม"); assert.equal(w.visionCalls.length, 0); assert.equal(w.state("A").status, "waiting_weight");
});
// ---- regressions of the module 6 run on Make, 2026-12-30: W15 (baht or salung beside grams) and W19 (weights under 0.001)
const typed = (text, seed = {}) => { // one text while the weight is awaited; also which arms after module 6 took it
  const w = world(seen("gold", "18K")); w.photo("A"); Object.assign(w.state("A"), seed);
  const arms = [], call = w.call.bind(w), first = new Map(w.scenario.modules.filter((m) => m.parent?.moduleId === 7).map((m) => [m.id, m.parent.index])), sent = w.sent.length;
  w.call = (m, c) => { if (first.has(m.id)) arms.push(first.get(m.id)); return call(m, c); };
  w.text("A", text); return { w, arms, replies: w.sent.slice(sent) };
};
const asksAgain = (text) => {
  const { w, arms, replies } = typed(text);
  assert.deepEqual(arms, [1], `${text}: only the arm that asks again`); assert.equal(replies.length, 1, text); assert.match(replies[0].text, /รบกวนแจ้งน้ำหนักเป็นตัวเลข/, text);
  assert.equal(w.visionCalls.length, 0, text); assert.equal(w.history().length, 0, text); assert.equal(w.state("A").status, "waiting_weight", text); assert.equal(w.state("A").attempts, 1, text); noPrice(w);
};
const isRead = (text, grams) => { const { w, arms } = typed(text); assert.deepEqual(arms, [3], `${text}: only the arm that goes on to the AI`); assert.equal(w.visionCalls.length, 1, text); assert.equal(w.history()[0].weight_grams, grams, text); };
locked("W15 baht or salung beside grams: asks again, the grams alone are never taken", () => {
  for (const t of ["1 บาท 2 กรัม", "1บาท2กรัม", "2 กรัม 1 บาท", "2 สลึง 3 กรัม", "3 กรัม 2 สลึง", "1 บาท 2 สลึง 3 กรัม", "หนึ่งบาท 2 กรัม", "ครึ่งสลึง 0.5 กรัม", "ทอง 96.5% 1 บาท 2 กรัม", "1 บาท 2g", "1 Baht 2 grams", "1 บาท 2 กรัม ได้กี่บาท", "1 บาท", "2 สลึง"]) asksAgain(t);
});
locked("W15b the second time staff take over and are not told the grams alone", () => {
  const { w, arms } = typed("1 บาท 2 กรัม", { attempts: 1 });
  assert.deepEqual(arms, [2]); assert.equal(w.state("A").status, "handover"); assert.equal(w.visionCalls.length, 0); assert.equal(line(w.staff.at(-1), "น้ำหนักที่แจ้ง"), "ไม่มี"); noPrice(w);
});
locked("W15c grams alone are read as before, also beside the question กี่บาท", () => {
  for (const [t, g] of [["2 กรัม", 2], ["15.2 กรัม", 15.2], ["5.25", 5.25], ["ทอง 18K 5.25 กรัม", 5.25], ["10 กรัม ได้กี่บาท", 10], ["10 กรัม กี่ บาทคะ", 10], ["ได้กี่บาทคะ 10 กรัม", 10]]) isRead(t, g);
});
locked("W15e an amount of money beside grams is not a weight: the grams are read", () => {
  for (const [t, g] of [["10 กรัม ราคา 5000 บาทได้ไหม", 10], ["10 กรัม ราคา 5,000 บาทได้ไหม", 10], ["10กรัมราคา5,000บาทได้ไหม", 10], ["10 กรัม 5000 บาท", 10], ["10 กรัม ขาย 12,500 บาท", 10], ["ราคา 5000 บาท 10 กรัม", 10], ["5,000 บาท 10 กรัม ได้ไหม", 10], ["10 กรัม ราคา 200 บาท", 10], ["10 กรัม ราคา 1000 บาท", 10], ["10 กรัม 5000 บาท หรือ 6,000 บาท", 10], ["10 grams 5,000 baht ok?", 10], ["ทอง 18K 5.25 กรัม 1,000,000 บาท", 5.25]]) isRead(t, g);
});
locked("W15f a weight in baht or salung is still caught when a price stands beside it", () => {
  for (const t of ["1 บาท 2 กรัม ราคา 70000 บาทได้ไหม", "1 บาท 2 กรัม ราคา 70,000 บาทได้ไหม", "2 กรัม 70000 บาท อีกเส้น 1 บาท", "5 กรัม ราคาเท่าไหร่ อีกวง 1 บาท", "5 กรัม ราคา 9,000 บาท อีกวง 2 สลึง", "สลึงละ 5000 บาท 10 กรัม", "ราคาทอง 1 บาท 2 กรัม", "10 กรัม 5000 บาท 6000 บาท 7000 บาท"]) asksAgain(t);
});
locked("W15g not clearly money: asks again", () => {
  for (const t of ["199 บาท 2 กรัม", "2,50 บาท 2 กรัม", "0,50 บาท 2 กรัม", "0,500 บาท 2 กรัม", "1,5 บาท 2 กรัม", "1.250 บาท 2 กรัม", "200.5 บาท 2 กรัม", "ทอง 965 บาทนึง 2 กรัม", "ทอง 9999 บาทนึง 2 กรัม", "ทอง 750 บาท 2 กรัม", "10 กรัม ราคา 5 พันบาท", "10 กรัม บาทละเท่าไหร่", "5,000 บาท", "5000 บาท", "10 บาท", "10 สลึง", "10 บาท/สลึง", "5,000 สลึง 2 กรัม"]) asksAgain(t);
});
locked("W15h 128 real weights in baht or salung beside grams: the grams alone are never taken", () => {
  let n = 0;
  for (const b of ["0.25", "0.5", "1", "1.5", "2", "3", "5", "10", "15.25", "20", "50", "96.5", "99", "100", "131", "199"]) for (const t of [`${b} บาท 2 กรัม`, `${b}บาท2กรัม`, `2 กรัม ${b} บาท`, `ทอง ${b} บาท 2 กรัม ราคา 70000 บาท`, `2 กรัม 70000 บาท อีกเส้น ${b} บาท`, `ราคา ${b} บาท 2 กรัม`, `${b} baht 2 grams`, `${b} สลึง 2 กรัม`]) { n++; assert.deepEqual(typed(t).arms, [1], t); }
  assert.equal(n, 128);
});
locked("W15d baht in the answer about purity changes nothing", () => {
  const w = ask(shipped(seen("gold", "")), "10 กรัม"); assert.equal(w.state("A").status, "waiting_purity"); w.text("A", "ทอง 18K ราคา 1 บาท"); const [h] = w.history();
  assert.equal(h.weight_grams, 10); assert.equal(h.purity_grade, "750"); assert.equal(w.visionCalls.length, 1);
});
locked("W19 more than 0 and under 0.001 gram: one reply, no AI request", () => {
  for (const t of ["0.0005 กรัม", "0.0005", "0.0009 กรัม", "0.000999", ".0009999", "0.000001", "0 กรัม", "0.000 กรัม"]) asksAgain(t);
  const { w, arms } = typed("0.0005 กรัม", { attempts: 1 }); assert.deepEqual(arms, [2]); assert.equal(w.state("A").status, "handover"); assert.equal(w.visionCalls.length, 0); noPrice(w);
});
locked("W19b both edges: 0.001 and 1999.999 are read, 2000 is not", () => {
  for (const [t, g] of [["0.001 กรัม", 0.001], ["0.0011", 0.0011], ["0.01 กรัม", 0.01], ["1999.99 กรัม", 1999.99], ["1999.999", 1999.999]]) isRead(t, g);
  for (const t of ["2000 กรัม", "2000.001", "99999999"]) asksAgain(t);
});
locked("W19c every weight takes exactly one way, on the first and on the second try", () => {
  for (const attempts of [0, 1]) for (const n of ["0", "0.0001", "0.0005", "0.000999", "0.001", "0.0010001", "0.002", "0.5", "1", "1999", "1999.99", "1999.999", "2000", "2000.01"]) assert.equal(typed(`${n} กรัม`, { attempts }).arms.length, 1, `${n}, attempts ${attempts}`);
});
// one list of bad price records, used when the item is valued and again when the record is edited before the press
const CLOCK = new World().now, at = (min) => new Date(CLOCK.getTime() + min * 6e4); // minutes from the simulator's clock
const BAD_PRICE = [
  ["record deleted", null, "ไม่มีราคาสำหรับโลหะ"], ["metal_type empty", { metal_type: "" }, "ไม่มีราคาสำหรับโลหะ"], ["metal_type of another metal", { metal_type: "silver" }, "ไม่ตรงกับโลหะหรือเกรด"],
  ["purity_grade of another grade", { purity_grade: "585" }, "ไม่ตรงกับโลหะหรือเกรด"], ["purity_grade missing", { purity_grade: undefined }, "ไม่ตรงกับโลหะหรือเกรด"],
  ["purity_fraction 0", { purity_fraction: 0 }, "ข้อมูลราคาผิดปกติ"], ["purity_fraction 75", { purity_fraction: 75 }, "ข้อมูลราคาผิดปกติ"], ["purity_fraction missing", { purity_fraction: undefined }, "ข้อมูลราคาผิดปกติ"], ["purity_fraction of another grade", { purity_fraction: 0.965 }, "ไม่ตรงกับเกรด"],
  ["pure price 0", { pure_price_per_gram: 0 }, "ข้อมูลราคาผิดปกติ"], ["pure price negative", { pure_price_per_gram: -1000 }, "ข้อมูลราคาผิดปกติ"], ["pure price missing", { pure_price_per_gram: undefined }, "ข้อมูลราคาผิดปกติ"], ["pure price below the buy price", { pure_price_per_gram: 800 }, "ข้อมูลราคาผิดปกติ"],
  ["buy price 0", { buy_price_per_gram: 0 }, "ข้อมูลราคาผิดปกติ"], ["buy price negative", { buy_price_per_gram: -1 }, "ข้อมูลราคาผิดปกติ"], ["buy price missing", { buy_price_per_gram: undefined }, "ข้อมูลราคาผิดปกติ"], ["buy price above the metal value", { buy_price_per_gram: 751 }, "ข้อมูลราคาผิดปกติ"],
  ["currency USD", { currency: "USD" }, "สกุลเงิน"], ["currency missing", { currency: undefined }, "สกุลเงิน"], ["price_source empty", { price_source: "" }, "ไม่มีแหล่งที่มา"], ["price_source missing", { price_source: undefined }, "ไม่มีแหล่งที่มา"],
  ["price_source MOCK", { price_source: "MOCK" }, "MOCK"], ["price_source mock in lower case", { price_source: "shop mock test" }, "MOCK"],
  ["approved_by empty", { approved_by: "" }, "ร้านยังไม่อนุมัติ"], ["approved_by missing", { approved_by: undefined }, "ร้านยังไม่อนุมัติ"], ["active false", { active: false }, "ถูกปิดใช้งาน"], ["active missing", { active: undefined }, "ถูกปิดใช้งาน"],
  ["updated_at missing", { updated_at: undefined }, "ไม่เป็นปัจจุบัน"], ["updated_at 24 h 1 min old", { updated_at: at(-1441) }, "ไม่เป็นปัจจุบัน"], ["updated_at 6 min in the future", { updated_at: at(6) }, "ไม่เป็นปัจจุบัน"],
];
both("price table problems: every bad record is refused for its own reason", () => {
  for (const [name, over, reason] of BAD_PRICE) {
    const w = ask(world(seen("gold", "18K"), { prices: over ? { "gold:750": price("gold", 750, over) } : {} })), [h] = w.history();
    assert.equal(h.valuation_status, "insufficient_data", name); assert.ok(h.status_reason.includes(reason), `${name}: ${h.status_reason}`); assert.equal(h.estimated_value, undefined); assert.equal(w.buttons.length, 0); noPrice(w);
  }
});
unlocked("price age limits: just under 24 h and up to 5 min ahead are accepted", () => {
  for (const updated_at of [at(-1439), at(5)]) assert.equal(ask(world(seen("gold", "18K"), { mode: PILOT, prices: { "gold:750": price("gold", 750, { updated_at }) } })).buttons.length, 1);
});
both("invalid purity stamp is not guessed (18KGP, 1000, GOLD)", () => {
  for (const s of ["18KGP", "1000", "GOLD"]) { const w = ask(world(seen("gold", s))); assert.equal(w.state("A").status, "waiting_purity", s); noPrice(w); }
  const w = ask(world(seen("gold", "925"))); assert.match(w.history()[0].status_reason, /ไม่มีราคา/); noPrice(w); // gold + silver stamp
});

// ---- feature flag
unlocked("PILOT_MODE: staff get the price, the customer does not", () => {
  const w = ask(world(seen("gold", "18K"), { mode: PILOT }));
  assert.match(w.staff[0], /ราคาเสนอซื้อจริง: 6,750\.00 บาท/); assert.match(w.staff[0], /ความพร้อมในการเสนอราคา: READY\n/); assert.match(w.staff[0], /BLOCKED จนกว่าพนักงานจะกดอนุมัติ/);
  assert.match(w.sent.at(-1).text, /ทีมงานกำลังตรวจสอบ/); noPrice(w); assert.equal(w.state("A").status, "awaiting_approval");
});
both("flag missing or misspelled behaves as PILOT", () => {
  for (const mode of [undefined, "", "auto", "AUTO", "AUTO_APPRAISAL_MODE "]) { const w = ask(world(seen("gold", "18K"), { mode })); assert.equal(w.history()[0].delivery, "staff_review", String(mode)); noPrice(w); }
});
unlocked("switching the flag changes behaviour with the same scenario", () => {
  const w = ask(world(seen("gold", "18K"), { mode: PILOT })); noPrice(w);
  w.db.__DS_CONFIG__.get("precious_ai").mode = AUTO; ask(w); assert.equal(quoted(w).length, 1);
  w.db.__DS_CONFIG__.get("precious_ai").mode = PILOT; ask(w); assert.equal(quoted(w).length, 1);
});
unlocked("AUTO: after an automatic price (modules 51 and 71) the item is over: a question about gold is answered at once, not left unseen until the old deadline", () => {
  const first = () => ask(world(seen("gold", "18K"))); // module 51: price in the same run as the AI
  const second = () => { const w = ask(world(seen("gold", ""))); assert.equal(w.state("A").status, "waiting_purity"); w.state("A").v_stamp = "18K"; w.text("A", "ทอง 18K"); return w; }; // module 71: set up by hand, a stamp is normally priced in 51
  for (const [id, make] of [[51, first], [71, second]]) for (const min of [0, 1, 29, 31]) {
    const at = `module ${id}, ${min} min later`, w = make(); assert.equal(quoted(w).length, 1, at); assert.equal(w.state("A").status, "done", at);
    w.minutes(min); const [sent, staff, asked] = [w.sent.length, w.staff.length, w.visionCalls.length]; w.text("A", "รับซื้อทองไหม");
    assert.equal(w.sent.length, sent + 1, at); assert.match(w.sent.at(-1).text, /รับซื้อทองคำทุกเปอร์เซ็นต์/, at); assert.equal(w.staff.length, staff, at); assert.equal(w.visionCalls.length, asked, at); assert.equal(quoted(w).length, 1, "the price is not sent again"); assert.equal(w.state("A").expires_ts, 0, at);
    w.photo("A"); assert.equal(w.state("A").status, "waiting_weight", `${at}: a new item opens as usual`);
  }
});
unlocked("AUTO price cap: above the cap goes to staff, cap 0 or missing disables auto", () => {
  for (const [cap, n] of [[6750, 1], [6749, 0], [0, 0], [undefined, 0]]) assert.equal(quoted(ask(world(seen("gold", "18K"), { cap: cap ?? null }))).length, n, String(cap));
});

// ---- staff approval in PILOT_MODE
const pilot = (opt) => ask(world(seen("gold", "18K"), { mode: PILOT, ...opt }));
unlocked("PILOT: one button press sends the approved price once and records who approved", () => {
  const w = pilot(); noPrice(w); assert.equal(w.buttons.length, 1);
  w.minutes(5); w.press();
  assert.equal(quoted(w).length, 1); assert.match(quoted(w)[0].text, /6,750\.00 บาท/); assert.match(quoted(w)[0].text, /พนักงานตรวจสอบแล้ว/); assert.match(quoted(w)[0].text, /18K \(750\)/);
  const [h] = w.history(); assert.equal(h.delivery, "staff_approved"); assert.equal(h.approved_by, "777"); assert.equal(h.estimated_value, 6750); assert.equal(h.purity_status, "CONFIRMED");
  assert.equal(w.state("A").status, "done"); assert.equal(w.state("A").offer_text, undefined); assert.match(w.staff.at(-1), /ส่งราคาให้ลูกค้าแล้ว/);
  w.press(); assert.equal(quoted(w).length, 1, "second press sends nothing"); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา: รายการนี้ปิดแล้ว/);
});
unlocked("approval is refused for a stranger, another chat or a missing secret", () => {
  for (const how of [{ secret: "wrong" }, { secret: null }, { secret: "" }, { chat: "OTHER" }]) { const w = pilot(), n = w.staff.length; w.press(undefined, how); noPrice(w); assert.equal(w.staff.length, n); assert.equal(w.state("A").status, "awaiting_approval"); }
  const w = pilot({ config: { telegram_webhook_secret: "" } }); w.press(undefined, { secret: "" }); noPrice(w);
});
unlocked("a customer cannot approve through Messenger, by text or by an extra field", () => {
  const w = pilot(); w.text("A", w.buttons[0].callback_data);
  w.meta({ object: "page", entry: [], callback_query: { from: { id: 1 }, message: { chat: { id: "__STAFF_CHAT_ID__" } }, data: w.buttons[0].callback_data } });
  noPrice(w); assert.equal(w.state("A").status, "awaiting_approval");
});
unlocked("approval re-checks time, purity, newer item and staff takeover", () => {
  for (const [name, act, why] of [
    ["window over", (w) => w.minutes(121), /เกินเวลาอนุมัติ/],
    ["purity no longer confirmed", (w) => { w.state("A").purity_status = "UNCONFIRMED"; }, /ยังไม่ยืนยันความบริสุทธิ์/],
    ["item saved before the purity rule existed", (w) => { delete w.state("A").purity_status; }, /ยังไม่ยืนยันความบริสุทธิ์/],
    ["new photo", (w) => { w.photo("A"); }, /รายการนี้ปิดแล้ว/],
    ["staff answered", (w) => { w.text("A", "สวัสดีค่ะ", { is_echo: true }); }, /รายการนี้ปิดแล้ว/],
  ]) { const w = pilot(); act(w); w.press(w.buttons[0]); assert.equal(quoted(w).length, 0, name); assert.match(w.staff.at(-1), why, name); }
  const w = pilot(); ask(w, "20 กรัม"); w.press(w.buttons[0]); assert.equal(quoted(w).length, 0, "old button, new item"); w.press(w.buttons[1]); assert.match(quoted(w)[0].text, /13,500\.00/);
});
// the price record is edited AFTER the Telegram report and BEFORE the press: the customer gets nothing
const EDITS = [...BAD_PRICE,
  // still a valid record, but not the one the report was based on
  ["buy price lowered", { buy_price_per_gram: 600 }, "ราคารับซื้อถูกแก้"], ["buy price raised within the metal value", { buy_price_per_gram: 700 }, "ราคารับซื้อถูกแก้"],
  ["pure price changed", { pure_price_per_gram: 1100 }, "ถูกแก้หลังออกรายงาน"], ["price_source changed", { price_source: "OTHER" }, "ถูกแก้หลังออกรายงาน"], ["approved_by changed", { approved_by: "someone" }, "ถูกแก้หลังออกรายงาน"], ["updated_at changed", { updated_at: at(1) }, "ถูกแก้หลังออกรายงาน"],
];
const edit = (w, over) => { if (over) w.db.__DS_PRICING__.set("gold:750", price("gold", 750, over)); else w.db.__DS_PRICING__.delete("gold:750"); };
for (const [name, over, reason] of EDITS) unlocked(`price edited before the press: ${name}`, () => {
  const w = pilot(), sent = w.sent.length; assert.equal(w.buttons.length, 1); edit(w, over); w.press();
  assert.equal(w.sent.length, sent, "nothing at all goes to the customer"); assert.match(w.staff.at(-1), /^\[PRECIOUS AI\] ไม่ได้ส่งราคา: /); assert.ok(w.staff.at(-1).includes(reason), w.staff.at(-1));
  assert.equal(w.history()[0].delivery, "staff_review"); assert.equal(w.history()[0].approved_by, undefined);
});
unlocked("the price grows too old between the report and the press", () => {
  for (const [wait, n] of [[60, 1], [62, 0]]) { const w = pilot({ prices: { "gold:750": price("gold", 750, { updated_at: at(-1379) }) } }); w.minutes(wait); w.press(); assert.equal(quoted(w).length, n, `${wait} min`); if (!n) assert.match(w.staff.at(-1), /ไม่เป็นปัจจุบัน/); }
});
unlocked("an item saved without a price record is refused", () => { const w = pilot(); delete w.state("A").offer_price_record; w.press(); noPrice(w); assert.match(w.staff.at(-1), /ถูกแก้หลังออกรายงาน/); });
unlocked("an unchanged record is sent, so the refusals above are caused by the edit", () => { const w = pilot(); assert.equal(w.state("A").offer_price_record, RECORD); edit(w, {}); w.press(); assert.equal(quoted(w).length, 1); });
locked("the same edits against a forged item in the shipped file: nothing is sent", () => {
  for (const [name, over] of [["no edit", {}], ...EDITS]) { const w = ask(shipped(seen("gold", "750"))); forge(w, "UNCONFIRMED"); edit(w, over); const sent = w.sent.length; w.press({ callback_data: "ok:A:abc" }); assert.equal(w.sent.length, sent, name); assert.match(w.staff.at(-1), /ยังไม่ยืนยันความบริสุทธิ์/, name); }
});
both("no price means no approve button", () => { const w = ask(world(seen("gold", "18K", { visual_condition: "blurry" }), { mode: PILOT })); assert.equal(w.buttons.length, 0); assert.equal(w.state("A").status, "staff_review"); assert.match(w.staff[0], /ราคาเสนอซื้อจริง: NOT_AVAILABLE/); assert.equal(w.state("A").offer_text, undefined, "no price text is kept"); });
unlocked("customer's own purity: priced by staff only after they confirmed it, never by the customer's word", () => {
  const w = ask(world(seen("gold", ""), { mode: PILOT })); w.text("A", "ทอง 96.5%"); noPrice(w); w.press();
  assert.match(quoted(w)[0].text, /ทอง 96\.5%/);
});
locked("customer's own purity stays UNCONFIRMED", () => { const w = ask(shipped(seen("gold", ""))); w.text("A", "ทอง 96.5%"); assert.match(w.staff.at(-1), /ความบริสุทธิ์: UNCONFIRMED/); isReport(w); });
both("mock prices are marked in the staff report and can never be offered", () => {
  const w = pilot({ prices: { "gold:750": price("gold", 750, { price_source: "MOCK" }) } });
  assert.match(w.staff[0], /แหล่งราคา: MOCK \[MOCK ข้อมูลทดสอบ ไม่ใช่ราคาจริง\]/); assert.match(w.staff[0], /ราคาเสนอซื้อจริง: NOT_AVAILABLE/); assert.equal(w.buttons.length, 0); noPrice(w);
});
unlocked("Messenger down at approval: item is closed and staff are told to answer", () => {
  const w = pilot(); w.fail.send = true; w.press(); assert.ok(w.staff.at(-1).includes(UNSURE)); assert.equal(w.history()[0].delivery, "send_unconfirmed");
  w.fail.send = false; w.press(); noPrice(w);
});

// ---- signed webhook
locked("Meta signature: missing, wrong key, changed body or empty secret are all ignored", () => {
  const go = (how, opt) => { const w = world(null, opt); w.event("A", { attachments: [{ type: "image", payload: { url: "https://x/1.jpg" } }], text: "ทอง" }, undefined, how); return [w.sent.length, w.ops]; };
  assert.equal(go({})[0], 1, "genuine event, Thai text escaped by Meta");
  for (const how of [{ signature: null }, { signature: "" }, { signature: "sha256=" }, { secret: "someone-else" }, { tamper: (x) => x.replace("1.jpg", "2.jpg") }]) assert.deepEqual(go(how), [0, 2], JSON.stringify(how));
  for (const meta_app_secret of ["", undefined, "short"]) assert.equal(go({ secret: meta_app_secret || "" }, { config: { meta_app_secret } })[0], 0, "no secret configured");
  assert.equal(go({}, { config: null })[0], 0, "config unreadable");
});
locked("verify token does not let an unsigned message in", () => {
  const w = world(null); w.event("A", { attachments: [{ type: "image", payload: { url: "https://x/1.jpg" } }] }, undefined, { signature: null, query: { "hub.challenge": "42", "hub.verify_token": "__VERIFY_TOKEN__" } });
  assert.equal(w.sent.length, 0); assert.equal(w.response, undefined);
});
both("secrets never reach staff, customers, the AI or history", () => {
  const w = pilot(); w.press(w.buttons[0] ?? { callback_data: "ok:A:abc" }); const all = JSON.stringify([w.staff, w.sent, w.visionCalls, w.history(), w.state("A")]);
  for (const s of Object.values(SECRETS)) assert.ok(!all.includes(s));
});

// ---- questions about selling gold
locked("gold questions get the fixed answer without AI and without an estimate", () => {
  for (const [q, a] of [["รับซื้อทองไหมคะ", /รับซื้อทองคำทุกเปอร์เซ็นต์/], ["ทอง 18K รับซื้อไหม", /ทุกเปอร์เซ็นต์/], ["ทองวันนี้ราคาเท่าไหร่", /ขึ้นกับชนิดทอง/], ["ขายทองได้ที่ไหน", /ทั้งสองสาขา/], ["ตรวจทองด้วย x-ray ฟรีไหม", /3 ชิ้นแรก/]]) {
    const w = world(null); w.text("A", q); assert.equal(w.sent.length, 1, q); assert.match(w.sent[0].text, a, q); assert.equal(w.visionCalls.length + w.staff.length, 0);
  }
});
// C2: a question about gold is written down before it is answered, so the same message is answered once
const GOLD = "รับซื้อทองไหม", goldAt = (w, mid, id = "A") => w.event(id, { mid, text: GOLD });
const markOf = (mid) => `|${createHmac("sha256", "seen").update(mid, "utf8").digest("hex").slice(0, 12)}`; // how the record remembers a message
locked("C2.1 a new message is answered and the same message again is not, at once, later or after another customer", () => {
  const w = shipped(null); goldAt(w, "g1"); assert.equal(w.sent.length, 1); const first = structuredClone(w.state("A"));
  assert.deepEqual([first.last_mid, first.status ?? "new", first.expires_ts ?? 0, first.record_key, first.page_id], ["g1", "new", 0, "A", "__PAGE_ID__"]); assert.ok(first.created_at instanceof Date);
  goldAt(w, "g1"); goldAt(w, "g1"); goldAt(w, "g1", "B"); goldAt(w, "g1"); w.minutes(180); goldAt(w, "g1"); assert.deepEqual(w.sent.map((m) => m.to), ["A", "B"]); assert.deepEqual(w.state("A"), first, "a repeated message changes nothing");
  goldAt(w, "g2"); assert.equal(w.sent.length, 3, "the same words in a new message are a new question"); assert.equal(w.state("A").last_mid, "g2"); assert.deepEqual(w.state("A").created_at, first.created_at);
  assert.equal(w.staff.length + w.visionCalls.length, 0);
});
locked("C2.2 five copies waiting in the queue get one answer", () => { const w = shipped(null); w.queue = []; for (let i = 0; i < 5; i++) goldAt(w, "g1"); w.flush(); assert.equal(w.sent.length, 1); });
locked("C2.3 no field of the record changes, except the message id and the list of ids already acted on", () => {
  const mods = new World().scenario.modules, data = mods.find((m) => m.id === 288).config.mapper.data, fields = JSON.parse(readFileSync(new URL("data-structures.json", import.meta.url), "utf8")).kairichy_precious_state;
  assert.equal(mods.find((m) => m.id === 288).module, "datastore:UpdateRecord"); assert.deepEqual(Object.keys(data), ["record_key", "page_id", "last_mid", "seen_mids", "created_at"]); // an update of its own fields: what another run saved is not touched (E2)
  const w = shipped(null), before = Object.fromEntries(fields.map((f, i) => [f.name, f.type === "number" ? i + 1 : f.type === "date" ? new Date("2026-12-01T00:00:00Z") : `v${i}`]));
  Object.assign(before, { record_key: "A", page_id: "__PAGE_ID__", status: "staff_review" }); w.db.__DS_STATE__.set("A", structuredClone(before)); goldAt(w, "g1"); assert.equal(w.sent.length, 1); assert.deepEqual(w.state("A"), { ...before, last_mid: "g1", seen_mids: markOf("g1") + before.seen_mids });
  const real = ask(shipped(seen("gold", "750"))); real.minutes(121); const item = structuredClone(real.state("A")), n = real.sent.length; goldAt(real, "g1"); assert.equal(real.sent.length, n + 1); assert.deepEqual(real.state("A"), { ...item, last_mid: "g1", seen_mids: markOf("g1") + item.seen_mids }); assert.equal(real.state("A").purity_status, "UNCONFIRMED");
});
locked("C2.4 saved before it is sent: a run that stops or a send that fails in between never leads to a second answer", () => {
  const mods = new World().scenario.modules; assert.equal(mods.find((m) => m.id === 264).follows, 288); assert.equal(mods.find((m) => m.id === 264).filter, undefined);
  for (const [stop, sent] of [[{ id: 288, when: "before" }, 1], [{ id: 288, when: "after" }, 0], [{ id: 264, when: "before" }, 0], [{ id: 264, when: "after" }, 1]]) { const w = shipped(null); w.stop = stop; goldAt(w, "g1"); goldAt(w, "g1"); goldAt(w, "g1"); assert.equal(w.sent.length, sent, JSON.stringify(stop)); }
  const w = shipped(null, { fail: { send: true } }); goldAt(w, "g1"); assert.equal(w.state("A").last_mid, "g1"); assert.equal(w.staff.length, 1); assert.match(w.staff[0], /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); w.fail = {}; goldAt(w, "g1"); assert.equal(w.sent.length, 0); assert.equal(w.staff.length, 1, "staff have it: told once");
});
locked("C2.5 the save fails: the customer is answered and staff are told that a copy may be answered again", () => {
  const w = shipped(null, { fail: { module: 288 } }); goldAt(w, "g1"); assert.equal(w.sent.length, 1); assert.equal(w.staff.length, 1); assert.match(w.staff[0], /บันทึกข้อความล่าสุดไม่สำเร็จ/); assert.match(w.staff[0], /PSID: A/);
});
locked("C2.6 the question does not disturb what comes next: a photo, a weight, a staff reply", () => {
  const w = shipped(seen("gold", "750")); goldAt(w, "g1"); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight"); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 1); isReport(w); const n = w.sent.length; goldAt(w, "g1"); assert.equal(w.sent.length, n, "an item is open");
  const v = shipped(null); goldAt(v, "g1"); v.text("A", "ค่ะ", { is_echo: true }); assert.equal(v.state("A").status, "human"); goldAt(v, "g2"); assert.equal(v.sent.length, 1); v.minutes(31); goldAt(v, "g2"); assert.equal(v.sent.length, 2);
});
// What C2 does not yet do. The wanted behaviour is written down and fails today, so it is reported as "todo", never as a
// pass: each needs a change of the design that the owner has not approved. Drop the mark when the change is made.
const wanted = (name, fn) => nodeTest(`[SHIPPED] ${name}`, { todo: "FAIL today: waits for the owner's decision" }, (t) => { group = "SHIPPED"; return fn(t); });
const goldBody = (mid, id = "A") => page1(from(id, { mid, text: GOLD }));
// Two deliveries, sequential processing off: the second starts after d modules of the first, then they take turns.
const sideBySide = (first, second, d) => {
  const w = shipped(seen("gold", "750")); w.queue = []; for (const b of [first, second]) w.meta({ object: "page", entry: [b] });
  const [x, y] = w.queue.map((h) => w.run(h)); w.queue = null; for (let i = 0, a = false, b = false; !a || !b; i++) { if (!a) a = x.next().done; if (i >= d && !b) b = y.next().done; } return w;
};
const everyOverlap = (a, b, check) => { for (const [x, y] of [[a, b], [b, a]]) for (let d = 0; d <= 14; d++) check(sideBySide(x, y, d), `second starts after ${d}`); };
const EVENTS_NEXT = { "the same message again": () => goldBody("g1"), "the customer writes again": () => page1(from("A", { mid: "n1", text: "สวัสดี" })), "another customer writes": () => page1(from("B", { mid: "n2", text: "สวัสดี" })) };
const stoppedBeforeSending = () => { const w = shipped(null); w.stop = { id: 264, when: "before" }; goldAt(w, "g1"); assert.equal(w.stop, null); assert.equal(w.sent.length, 0); w.minutes(10); return w; };
locked("C2.7 sequential processing on: copies at once get one answer, and what the same customer sends next to them is kept", () => {
  assert.equal(RUN_SETTINGS.sequential, true);
  for (const n of [2, 3, 5]) { const w = shipped(null); w.queue = []; for (let i = 0; i < n; i++) goldAt(w, "g1"); w.flush({ sequential: true }); assert.equal(w.sent.length, 1, `${n}`); }
  for (const order of [["g", "p"], ["p", "g"]]) { const w = shipped(null); w.queue = []; for (const k of order) k === "g" ? goldAt(w, "g1") : w.photo("A"); w.flush({ sequential: true }); assert.equal(w.state("A").status, "waiting_weight"); assert.ok(w.state("A").item_id); }
  const w = shipped(null); w.queue = []; goldAt(w, "g1"); w.text("A", "ค่ะ", { is_echo: true }); goldAt(w, "g1"); goldAt(w, "g2"); w.flush({ sequential: true }); assert.equal(w.sent.length, 1); assert.equal(w.state("A").status, "human");
});
locked("C2.8 sequential processing off: another customer's question never touches this one, and a copy that starts after the save is refused", () => {
  everyOverlap(goldBody("g1"), goldBody("g2", "B"), (w, at) => { assert.deepEqual(w.sent.map((m) => m.to).sort(), ["A", "B"], at); assert.equal(w.state("A").last_mid, "g1", at); assert.equal(w.state("B").last_mid, "g2", at); });
  const w = shipped(null); w.stop = { id: 264, when: "before" }; w.queue = []; goldAt(w, "g1"); w.flush({ sequential: false }); goldAt(w, "g1"); assert.equal(w.sent.length, 0);
});
locked("C2.9 A then B: each is answered once, and B again is not", () => { const w = shipped(null); for (const m of ["a", "b", "b", "b"]) goldAt(w, m); assert.equal(w.sent.length, 2); });
locked("C2.10 stopped between the save and the answer: no second answer, no AI, and the customer's next question is served", () => {
  for (const [name, next] of Object.entries(EVENTS_NEXT)) { const w = stoppedBeforeSending(); w.meta({ object: "page", entry: [next()] }); assert.equal(w.sent.length + w.visionCalls.length, 0, name); }
  const w = stoppedBeforeSending(); assert.equal(w.state("A").last_mid, "g1"); goldAt(w, "g2"); assert.equal(w.sent.length, 1);
});
locked("C2.11 F8 with C2: staff answered further on in the delivery, so the question is neither answered nor written down, also when it comes twice", () => {
  for (const sequential of [true, false]) { const w = shipped(null); w.queue = []; for (let i = 0; i < 2; i++) batch(w, words("A", GOLD, "g1"), echoTo("A")); w.flush({ sequential }); assert.equal(w.sent.length, 0); assert.equal(w.state("A").status, "human"); assert.notEqual(w.state("A").last_mid, "g1"); }
});
wanted("C2.12 sequential processing off: the same message twice at once gets one answer", () => everyOverlap(goldBody("g1"), goldBody("g1"), (w, at) => assert.equal(w.sent.length, 1, at)));
locked("C2.13 sequential processing off: a question does not undo a new item saved next to it", () => {
  everyOverlap(goldBody("g1"), page1(from("A", { mid: "p1", attachments: [{ type: "image", payload: { url: "https://cdn.test/1.jpg" } }] })), (w, at) => assert.equal(w.state("A").status, "waiting_weight", at));
});
locked("C2.14 sequential processing off: a question does not undo a staff reply saved next to it", () => {
  everyOverlap(goldBody("g1"), { id: "__PAGE_ID__", messaging: [{ sender: { id: "__PAGE_ID__" }, recipient: { id: "A" }, timestamp: 1, message: { mid: "e1", text: "ค่ะ", is_echo: true } }] }, (w, at) => assert.equal(w.state("A").status, "human", at));
});
locked("C2.15 A, B, then A again: the old message is not answered a second time", () => { const w = shipped(null); for (const m of ["a", "b", "a"]) goldAt(w, m); assert.equal(w.sent.length, 2); });
// The same delivery, byte for byte, long after newer messages: Meta tries again for up to 36 hours.
const PIC = (mid) => ({ mid, attachments: [{ type: "image", payload: { url: `https://cdn.test/${mid}.jpg` } }] });
const post = (w, id, message, ts = w.now.getTime()) => { w.meta({ object: "page", entry: [page1({ sender: { id }, recipient: { id: "__PAGE_ID__" }, timestamp: ts, message })] }); return () => post(w, id, message, ts); };
const all = (w) => structuredClone([w.sent, w.staff, w.visionCalls, w.history(), [...w.db.__DS_STATE__], config(w).ai_month_count, config(w).ai_month_thb]);
locked("C2.17 a message acted on before changes nothing when it comes again behind newer ones: photo, weight, question", () => {
  const w = shipped(seen("gold", "750")), again = {}; const send = (name, message) => { again[name] = post(w, "A", message); w.minutes(1); };
  const none = (at) => { for (const [name, f] of Object.entries(again)) { const before = all(w); f(); assert.deepEqual(all(w), before, `${name} again, ${at}`); } };
  send("question 1", { mid: "q1", text: GOLD }); send("question 2", { mid: "q2", text: GOLD }); none("no item yet");
  send("photo 1", PIC("p1")); send("photo 2", PIC("p2")); none("item open"); send("weight", { mid: "w1", text: "10 กรัม" }); assert.equal(w.visionCalls.length, 1); none("waiting for staff");
  w.minutes(125); none("staff window over"); send("photo 3", PIC("p3")); none("second item open"); assert.equal(w.visionCalls.length, 1);
  w.minutes(31); none("second item expired"); w.minutes(1440); none("a day later"); assert.equal(w.state("A").photo_mid, "p3");
});
locked("C2.18 a weight sent before the photo is never used for that photo's item, however late it comes; the next one is", () => {
  for (const text of ["10 กรัม", "ไม่ทราบ", "สวัสดี"]) {
    const w = shipped(seen("gold", "750")), late = post(w, "A", { mid: "old", text }); assert.equal(w.sent.length, 0); w.minutes(1); post(w, "A", PIC("p1")); w.minutes(1);
    const before = all(w); late(); assert.deepEqual(all(w), before, text); post(w, "A", { mid: "new", text: "5 กรัม" }); assert.equal(w.visionCalls.length, 1); assert.equal(w.history()[0].weight_grams, 5);
  }
  const v = shipped(seen("gold", "")), late = post(v, "A", { mid: "old", text: "เงินแท้ 925" }); v.minutes(1); post(v, "A", PIC("p1")); post(v, "A", { mid: "w", text: "5 กรัม" }); assert.equal(v.state("A").status, "waiting_purity"); const n = all(v); late(); assert.deepEqual(all(v), n);
  const x = shipped(seen("gold", "750")), pic = post(x, "A", PIC("p0"), x.now.getTime() - 6e4); assert.equal(x.sent.length, 1); void pic; const y = shipped(seen("gold", "750")); post(y, "A", PIC("p1")); const s = all(y); post(y, "A", PIC("p0"), y.now.getTime() - 6e4); assert.deepEqual(all(y), s, "an older photo is not added to a newer item");
});
locked("C2.19 the list keeps the last 60 marks, survives every step of an item, and stays with its own customer", () => {
  const w = shipped(null); for (let i = 0; i < 70; i++) goldAt(w, `m${i}`); assert.equal(w.state("A").seen_mids, Array.from({ length: 60 }, (_, i) => markOf(`m${69 - i}`)).join(""));
  const n = w.sent.length; for (let i = 10; i < 70; i++) goldAt(w, `m${i}`); assert.equal(w.sent.length, n); goldAt(w, "m69", "B"); assert.equal(w.sent.length, n + 1);
  const v = ask(shipped(seen("gold", "750"))); assert.equal(v.state("A").seen_mids, markOf("m2") + markOf("m1")); v.text("A", "ค่ะ", { is_echo: true }); assert.ok(v.state("A").seen_mids.endsWith(markOf("m2") + markOf("m1")));
});
unlocked("C2.20 approving a price keeps the list, so an old message cannot reopen the item afterwards", () => {
  const w = world(seen("gold", "750"), { mode: PILOT }); const old = post(w, "A", PIC("p1")); w.minutes(1); post(w, "A", { mid: "w1", text: "10 กรัม" }); const list = w.state("A").seen_mids; w.press(); assert.equal(quoted(w).length, 1); assert.equal(w.state("A").seen_mids, list); w.minutes(1); const before = all(w); old(); assert.deepEqual(all(w), before);
});
locked("C2.21 a staff reply delivered again does not close the item that the customer opened later; a new reply does", () => {
  for (const vision of [seen("gold", "750"), seen("gold", "")]) {
    const w = shipped(vision), echo = { id: "__PAGE_ID__", messaging: [{ sender: { id: "__PAGE_ID__" }, recipient: { id: "A" }, timestamp: w.now.getTime(), message: { mid: "e1", text: "ค่ะ", is_echo: true } }] }, reply = () => w.meta({ object: "page", entry: [echo] });
    reply(); assert.equal(w.state("A").status, "human"); w.minutes(40); post(w, "A", PIC("p1")); if (!vision.visible_stamp) post(w, "A", { mid: "w1", text: "5 กรัม" });
    const before = all(w); assert.match(w.state("A").status, /^waiting_/); reply(); assert.deepEqual(all(w), before); w.text("A", "ค่ะ", { is_echo: true }); assert.equal(w.state("A").status, "human");
  }
});
locked("C2.22 an older photo that arrives late does not replace an item that waits for its purity; a burst out of order is kept", () => {
  const w = shipped(seen("gold", "")); post(w, "A", PIC("p1")); post(w, "A", { mid: "w1", text: "5 กรัม" }); assert.equal(w.state("A").status, "waiting_purity"); const before = all(w); post(w, "A", PIC("p0"), w.now.getTime() - 6e4); assert.deepEqual(all(w), before);
  const v = shipped(seen("gold", "750")); post(v, "A", PIC("p2")); post(v, "A", PIC("p1"), v.now.getTime() - 1); assert.ok(v.state("A").photo_url_2); post(v, "A", { mid: "w", text: "5 กรัม" }, v.now.getTime() - 1); assert.equal(v.visionCalls.length, 1); assert.equal(v.history()[0].weight_grams, 5);
});
locked("C2.16 stopped between the save and the answer: staff are told once, whoever writes next", () => {
  for (const [name, next] of Object.entries(EVENTS_NEXT)) { const w = stoppedBeforeSending(); w.meta({ object: "page", entry: [next()] }); assert.equal(w.staff.filter((t) => /PSID:.*A/.test(t)).length, 1, name); const n = w.staff.length; w.text("C", "สวัสดี"); assert.equal(w.staff.length, n, name); }
});
locked("other topics are left to staff", () => {
  for (const q of ["รับฝากขายทองไหม", "หลอมทองที่ไหน", "เทิร์นทองได้ไหม", "รับซื้อนาฬิกาเรือนทองไหม", "จำนำทองได้ไหม", "รับซื้อทองคำขาวไหม", "รับซื้อทองเหลืองไหม", "รับซื้อทองชุบไหม", "สวัสดีค่ะ"]) { const w = world(null); w.text("A", q); assert.equal(w.sent.length, 0, q); }
});
locked("no automatic answer while staff handle the customer", () => {
  const w = pilot(), n = w.sent.length; w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n, "waiting for approval");
  w.text("A", "สวัสดีค่ะ", { is_echo: true }); w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n, "staff replied");
  w.minutes(31); w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n + 1);
});

// ---- conversation
both("two customers at once stay separate", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.photo("B"); w.text("B", "2 กรัม"); w.text("A", "10 กรัม");
  assert.deepEqual(w.history().map((h) => [h.psid, h.weight_grams]), [["B", 2], ["A", 10]]);
  if (group === "SHIPPED") { noPrice(w); assert.equal(quoted(w, "B").length, 0); return; }
  assert.match(quoted(w, "A")[0].text, /6,750\.00/); assert.match(quoted(w, "B")[0].text, /1,350\.00/);
});
locked("duplicate delivery of the same message is ignored", () => {
  const w = world(seen("gold", "18K")); w.photo("A", 1, { mid: "p" }); w.photo("A", 1, { mid: "p" });
  assert.equal(w.sent.length, 1); assert.equal(w.state("A").photo_url_2, undefined);
  w.text("A", "10 กรัม", { mid: "t" }); w.text("A", "10 กรัม", { mid: "t" });
  assert.equal(w.visionCalls.length, 1); assert.equal(w.history().length, 1);
});
locked("session expires after 30 minutes", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.minutes(31); w.text("A", "10 กรัม");
  assert.match(w.sent.at(-1).text, /หมดเวลา/); assert.equal(w.visionCalls.length, 0);
});
locked("staff reply pauses the bot for 30 minutes; the bot's own echo does not", () => {
  const w = world(seen("gold", "18K")); w.photo("A");
  w.text("A", "x", { is_echo: true, app_id: 123 }); assert.equal(w.state("A").status, "waiting_weight");
  w.text("A", "สวัสดีค่ะ", { is_echo: true }); w.text("A", "10 กรัม"); w.photo("A"); assert.equal(w.sent.length, 1);
  w.minutes(31); w.photo("A"); assert.equal(w.sent.length, 2);
});
locked("up to 3 photos of one item reach the AI; chat text never does", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.photo("A"); w.photo("A"); w.photo("A"); w.text("A", "10 กรัม โทร 0812345678");
  const [b] = w.visionCalls; assert.equal(b.messages[1].content.length, 3); assert.ok(b.messages[1].content.every((c) => /^https:/.test(c.image_url.url)));
  assert.ok(!JSON.stringify(b).includes("0812345678")); assert.equal(b.provider.data_collection, "deny"); assert.equal(b.response_format.json_schema.strict, true);
});
locked("customer asks for a person", () => { const w = ask(world(null), "ขอคุยกับแอดมินค่ะ"); assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); });
locked("daily quota: 5 items, then one hand-over, then quiet, then reset", () => {
  const w = world(seen("gold", "18K")); for (let i = 0; i < 5; i++) ask(w);
  const sent = w.sent.length, staff = w.staff.length;
  w.photo("A"); assert.equal(w.staff.length, staff + 1); assert.equal(w.sent.length, sent + 1);
  w.photo("A"); assert.equal(w.sent.length, sent + 1);
  w.minutes(1500); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight");
});
locked("ignored: plain chat, stickers, other pages", () => {
  const w = world(null); w.text("A", "สวัสดีค่ะ"); w.photo("A", 1, { attachments: [{ type: "image", payload: { url: "https://x", sticker_id: 369 } }] }); w.event("A", { text: "hi" }, "OTHER");
  assert.equal(w.sent.length + w.staff.length, 0);
});

// ---- failures
locked("AI failure or unreadable AI answer: hand over, no price, customer informed", () => {
  for (const [vision, fail] of [[null, { vision: true }], ["not json", {}]]) { const w = ask(world(vision, { fail })); assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); assert.match(w.sent.at(-1).text, /ทีมงาน/); noPrice(w); }
});
locked("Telegram failure: customer is still answered", () => { const w = ask(world(seen("gold", "18K"), { mode: PILOT, fail: { telegram: true } })); assert.match(w.sent.at(-1).text, /ทีมงาน/); assert.equal(w.history().length, 1); });
locked("Messenger send failure: staff are told to answer", () => { const w = world(null, { fail: { send: true } }); w.photo("A"); assert.match(w.staff[0], /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); });
both("finished items keep no photo links", () => {
  for (const w of [ask(world(seen("gold", "18K"))), ask(world(seen("gold", "18K"), { mode: PILOT })), ask(world(null, { fail: { vision: true } }))]) assert.ok(!JSON.stringify([w.state("A"), w.history()]).includes("cdn.test"));
});
both("installed copy: generated record keys, missing connections left out", () => {
  const ids = { __DS_STATE__: 1, __DS_CONFIG__: 2, __DS_PRICING__: 3, __DS_HISTORY__: 4 };
  const values = { ...ids, __TEAM_ID__: 9, __PAGE_ID__: "__PAGE_ID__", __VERIFY_TOKEN__: "v", __GRAPH_VERSION__: "v1.0", __PAGE_INBOX_APP_ID__: "5", __STAFF_CHAT_ID__: "-1001", __PAGE_TOKEN_HTTP_CONNECTION_ID__: null, __OPENROUTER_CONNECTION_ID__: null, __STAFF_TELEGRAM_CONNECTION_ID__: null };
  const scenario = install(group === "UNLOCKED" ? open(new World().scenario) : new World().scenario, { values, configKey: "k0", priceKeys: { "gold:750": "k1", "silver:925": "k2" }, forbidden: { chatIds: ["-1009"], botIds: [55] } });
  assert.doesNotMatch(JSON.stringify(scenario), /__IMTCONN__|apiKeyAccount":|__DS_/);
  const go = (metal, stamp, mode) => ask(world(seen(metal, stamp), { mode, scenario, stores: ids, configKey: "k0", prices: { k1: price("gold", 750), k2: price("silver", 925) } }));
  if (group === "SHIPPED") { isReport(go("gold", "18K", PILOT)); isReport(go("silver", "925", AUTO)); return; }
  assert.match(go("gold", "18K", PILOT).staff[0], /ราคาเสนอซื้อจริง: 6,750\.00/); assert.equal(quoted(go("silver", "925", AUTO)).length, 1);
  const approved = go("gold", "18K", PILOT); approved.press(undefined, { chat: "-1001" }); assert.equal(quoted(approved).length, 1);
  assert.match(go("gold", "965", PILOT).history()[0].status_reason, /ไม่มีราคา/);
});
both("installer: the LIVE chat and the LIVE bot are refused, and both must be named", () => {
  const { scenario } = new World(), names = [...new Set(JSON.stringify(scenario).match(/__(?!IMT)[A-Z_]+?__/g))], CHAT = "__STAFF_CHAT_ID__", BOT = "__STAFF_TELEGRAM_CONNECTION_ID__";
  const base = Object.fromEntries(names.map((k, i) => [k, 100 + i])), live = { chatIds: ["-1009"], botIds: ["55"] };
  const go = (own, forbidden = live) => install(scenario, { values: { ...base, [CHAT]: "-1001", [BOT]: 77, ...own }, forbidden });
  const telegram = (s) => s.modules.filter((m) => m.module.startsWith("telegram:")), used = (s, f) => [...new Set(telegram(s).map(f))];
  const ok = go({}); assert.equal(telegram(ok).length, 102 /* 88 on 2026-12-29 + twelve for the job, lock, time, photo and one-send notices of 2026-12-30 + two for an unknown cost (D1) */); assert.deepEqual(used(ok, (m) => m.config.mapper.chatId), ["-1001"]); assert.deepEqual(used(ok, (m) => m.config.parameters.__IMTCONN__), [77]);
  // both lists, each with at least one real id
  for (const list of ["chatIds", "botIds"]) {
    for (const bad of [undefined, null, [], "-1009", 55, [""], ["  "], [null], ["live"], ["\u20131009"], ["-1009", ""]]) assert.throws(() => go({}, { ...live, [list]: bad }), new RegExp(`forbidden\\.${list}`), `${list} ${JSON.stringify(bad)}`);
  }
  for (const bad of [null, {}, [], ["-1009", "55"]]) assert.throws(() => go({}, bad), /forbidden\.chatIds/);
  assert.throws(() => install(scenario, { values: base }), /forbidden\.chatIds/);
  // the LIVE ids, as text or number, with spaces or invisible characters on either side
  for (const pad of [(x) => x, Number, (x) => ` ${x}`, (x) => `${x} \n`, (x) => `\t${x}\u00a0`, (x) => `\u200b${x}\ufeff`, (x) => `${x[0]} ${x.slice(1)}`]) {
    assert.throws(() => go({ [CHAT]: pad("-1009") }), /__STAFF_CHAT_ID__ belongs to LIVE/); assert.throws(() => go({ [CHAT]: "-1009" }, { ...live, chatIds: ["-1", pad("-1009")] }), /__STAFF_CHAT_ID__ belongs to LIVE/);
    assert.throws(() => go({ [BOT]: pad("55") }), /__STAFF_TELEGRAM_CONNECTION_ID__ belongs to LIVE/); assert.throws(() => go({ [BOT]: 55 }, { ...live, botIds: [1, pad("55")] }), /__STAFF_TELEGRAM_CONNECTION_ID__ belongs to LIVE/);
  }
  // our own ids: blank or not a number is refused, spaces are taken off, no connection stays allowed
  for (const bad of [undefined, "", " ", "@group", "\u20131009"]) for (const k of [CHAT, BOT]) assert.throws(() => go({ [k]: bad }), new RegExp(`${k}: must be a numeric id`));
  assert.throws(() => go({ [CHAT]: null }), /__STAFF_CHAT_ID__: must be a numeric id/);
  assert.deepEqual(used(go({ [CHAT]: " -1001 " }), (m) => m.config.mapper.chatId), ["-1001"]);
  assert.deepEqual(used(go({ [BOT]: null }), (m) => m.config.parameters?.__IMTCONN__), [undefined]);
  assert.throws(() => go({ [CHAT]: "-1009" }), (err) => !err.message.includes("1009")); // the error does not show the id
  // the run settings are reference values: the installed copy does not carry them
  assert.doesNotMatch(JSON.stringify(ok), /autoCommit|sequential/);
});
locked("webhook verification needs the right token", () => {
  const w = world(null); const q = (t) => w.handshake({ "hub.mode": "subscribe", "hub.challenge": "42", "hub.verify_token": t }).response;
  assert.equal(q("__VERIFY_TOKEN__").body, "42"); assert.equal(q("wrong"), undefined);
});
locked("scenario ships inactive, without secrets or live ids", () => {
  const w = new World(); assert.equal(w.scenario.autoActivate, false);
  assert.doesNotMatch(JSON.stringify(w.scenario), /EAA[A-Za-z0-9]{20}|sk-or-|\d{8,10}:[\w-]{30}|Bearer|kairichy_conv_state|acid|หลอมต่อหน้า|รับจำนำ/);
  // the committed file may name no real data store or connection at all, only placeholders
  for (const m of w.scenario.modules) for (const k of ["datastore", "__IMTCONN__", "apiKeyAccount"]) {
    const v = m.config?.parameters?.[k];
    if (v !== undefined) assert.match(String(v), /^__[A-Z_]+__$/, `module ${m.id} ${k}`);
  }
});
both("operations per item (module runs counted offline)", (t) => {
  let max = 0;
  const count = (w, texts) => { const n = []; w.photo("A"); n.push(w.ops); for (const x of texts) { w.text("A", x); n.push(w.ops); } max = Math.max(max, ...n); return n.reduce((a, b) => a + b); };
  const r = { auto: count(world(seen("gold", "18K")), ["10 กรัม"]), pilot: count(world(seen("gold", "18K"), { mode: PILOT }), ["10 กรัม"]), pilotAskPurity: count(world(seen("gold", ""), { mode: PILOT }), ["10 กรัม", "ทอง 18K"]) };
  const w = world(null); w.text("A", "hi"); r.unrelated = w.ops; w.text("A", "รับซื้อทองไหม"); r.question = w.ops; w.text("A", "x", { is_echo: true, app_id: 1 }); r.botEcho = w.ops;
  const p = ask(world(seen("gold", "18K"), { mode: PILOT })); r.approve = p.press(p.buttons[0] ?? { callback_data: "ok:A:abc" }).ops; max = Math.max(max, r.approve);
  for (const fail of [{ vision: true }, { send: true }]) count(world(seen("gold", "18K"), { mode: PILOT, fail }), ["10 กรัม"]);
  t.diagnostic(JSON.stringify({ ...r, maxPerMessage: max })); assert.ok(r.auto <= (group === "SHIPPED" ? 29 : 28) /* 3 more than on 2026-12-29: state read again before a new item (13) and after the AI, config read again before the job is closed; 2 per customer message: the note of the run, written and wiped */ && /* shipped: AUTO in the config still goes to staff */ r.pilot <= 29 && r.unrelated <= 6 && r.question <= 8 /* 5 + last_mid saved before the answer (C2) + the note */ && r.approve <= 12 /* 11 + the record that lets one press send */ && r.botEcho === 1);
  assert.ok(max <= 20, `most expensive message: ${max}`); // 15 + the turn that keeps two AI requests apart (F2) + the note of the run
  const down = max; max = 0; count(world(seen("gold", "18K"), { mode: PILOT, fail: { telegram: true } }), ["10 กรัม"]); assert.ok(max <= down + 1, `one more for the alert that is kept while Telegram is down: ${max}`);
});

// ==== T1 of 2026-12-28: appraisal in the flow, item_id, approver, sealed edition, AI budget ====
const FEE = { fee_percent: 2, fee_thb: 100 };
const NOTE = { condition_notes: ["รอยขีดข่วนเล็กน้อย"], check_points: ["ตรวจรอยเชื่อม"] };
const guess = (grade, confidence = "medium", basis = "ตราประทับ") => ({ purity_estimate: { grade, confidence, basis } });
const second = (r) => r.split("\n\nKAI RICHY AI GOLD APPRAISAL\n")[1];
const config = (w) => w.db.__DS_CONFIG__.get("precious_ai");

locked("E01 the appraisal follows the owner's report: layout, working and every source kept apart", () => {
  const w = ask(shipped(seen("gold", "750", { ...NOTE, ...guess("750") }), { config: FEE }), "10 กรัม ทอง 18K"), [h] = w.history();
  assert.equal(second(w.staff[0]), `================================
รหัสรายการ: ${h.item_id}
รหัสคำขอ: ${h.request_id}
สถานะการประเมิน: AI_ESTIMATE (AI ประเมินเบื้องต้น ยังไม่ยืนยัน)
เหตุผลที่ยังเสนอราคาไม่ได้: ยังไม่ยืนยันความบริสุทธิ์ (UNCONFIRMED) รอพนักงานตรวจสอบ
[AI อ่านจากภาพ]
สภาพที่เห็น: รอยขีดข่วนเล็กน้อย
ความบริสุทธิ์ที่ AI คาดการณ์: 750 | ความมั่นใจ: ปานกลาง
เหตุผลที่คาดการณ์: ตราประทับ
(เป็นการคาดการณ์ ไม่ใช่ผลตรวจ และไม่ใช้คำนวณราคา)
[ลูกค้าแจ้ง]
โลหะ: ทอง | เกรด: 750 | น้ำหนัก: 10
[ผลตรวจทองจริงโดยพนักงาน]
ยังไม่มีผลตรวจจริง
[ค่าที่ใช้คำนวณ]
โลหะ: ทอง (ที่มา: ภาพ/ตราประทับ) | เกรด: 750 (ที่มา: ภาพ/ตราประทับ) | น้ำหนัก: ลูกค้าแจ้ง
[ราคาประเมินภายใน ยังไม่ยืนยัน ห้ามส่งลูกค้า]
ผลประเมิน: 6,515.00 บาท
วิธีคำนวณ: น้ำหนัก 10 กรัม × รับซื้อ 675.00 = 6,750.00 บาท หักส่วนหัก 2% (135.00) และค่าคงที่ 100.00
[ต้องตรวจเพิ่ม]
ทดสอบความบริสุทธิ์และชั่งน้ำหนักของชิ้นงานจริง
AI แนะนำให้ตรวจ: ตรวจรอยเชื่อม
================================`);
  assert.equal(h.appraisal_status, "AI_ESTIMATE"); assert.equal(h.ai_estimate_thb, 6515); assert.equal(h.offer_hash, undefined, "an estimate is not an offer"); isReport(w);
  assert.ok(w.sent.every((m) => !/6,515|6,750/.test(m.text)), "the estimate is for staff only");
});
locked("E02 the flow and appraise.mjs agree on status and amount for every combination", () => {
  let runs = 0; const seenStatus = new Set();
  const policies = [{ fee_percent: 0, fee_thb: 0 }, FEE, { fee_percent: 7.25, fee_thb: 33.33 }, { fee_percent: undefined }, { fee_percent: 100 }, { fee_source: "ตัวอย่าง" }, { fee_approved_by: "" }, { fee_thb: 1e6 }];
  const looks = [{}, { visual_condition: "partial" }, { visual_condition: "blurry" }, { visual_condition: undefined }, { confidence: "low" }, { metal_confidence: undefined }, { uncertainties: ["multiple_items"] }, { uncertainties: ["non_metal_parts"] }, { uncertainties: ["possible_plating"] }, guess("965"), { purity_grade: "585" }, { metal_type: "copper" }];
  const items = [["gold", "750", "ทอง 18K"], ["gold", "96.5%", ""], ["silver", "925", "เงินแท้"], ["platinum", "PT950", ""], ["white_gold", "750", ""], ["gold", "750", "ทอง 96.5%"], ["gold", "", "ทอง 18K"], ["unknown", "", "ทอง 18K"], ["gold", "18KGP", "ทอง 18K"], ["gold", "ABC", "ทอง 18K"], ["gold", "750", "ชุบทอง 18K"]];
  const claims = { "": {}, "ทอง 18K": { metal: "gold", grade: "750" }, "ทอง 96.5%": { metal: "gold", grade: "965" }, เงินแท้: { metal: "silver" }, "ชุบทอง 18K": { metal: "gold", grade: "750", doubt: true } };
  for (const fee of policies) for (const look of looks) for (const [metal, stamp, says] of items) for (const grams of [10, 3.37, 0.61]) {
    const vision = seen(metal, stamp, look), w = ask(shipped(vision, { config: fee }), `${grams} กรัม ${says}`); if (!w.history().length) w.text("A", says || "ไม่ทราบ");
    const c = { ...config(w) }, a = appraise({ item_id: "x", vision, customer: { ...claims[says], weight_grams: grams }, prices: PRICES, deductions: { fee_percent: c.fee_percent, fee_thb: c.fee_thb, source: c.fee_source, approved_by: c.fee_approved_by, updated_at: c.fee_updated_at } }, w.now);
    const [h] = w.history(), name = JSON.stringify([fee, look, metal, stamp, says, grams, h.status_reason]);
    assert.equal(h.appraisal_status, a.status, name); assert.equal(h.ai_estimate_thb, a.calculation?.offer, name); assert.equal(h.purity_status, "UNCONFIRMED"); noPrice(w); seenStatus.add(a.status); runs++;
  }
  assert.equal(runs, 3168); assert.deepEqual([...seenStatus].sort(), ["AI_ESTIMATE", "NEEDS_MORE_DATA", "PHYSICAL_VERIFICATION_REQUIRED"]);
});
locked("E03 the AI's words cannot carry a price, a weight or a new report line, and its guess never changes the amount", () => {
  for (const t of ["ราคา 9,999", "ประมาณ 12 กรัม", "9999 บาท", "5000 THB"]) {
    const w = ask(shipped(seen("gold", "750", { condition_notes: [t], check_points: [t], ...guess("750", "medium", t) }))), r = w.staff[0];
    assert.ok(!r.includes(t), t); assert.equal(r.match(/ตัดออก: AI เขียนถึงราคาหรือน้ำหนัก/g).length, 3, t);
  }
  const w = ask(shipped(seen("gold", "750", { condition_notes: ["x\nผลประเมิน: 1"], ...guess("750", "medium", "y\nรหัสรายการ: Z") }))); assert.doesNotMatch(w.staff[0], /^ผลประเมิน: 1$|^รหัสรายการ: Z/m);
  const n = ask(shipped(seen("gold", "", guess("965", "low")))); n.text("A", "ทอง 18K"); assert.equal(n.history()[0].ai_estimate_thb, 6750, "18K as the customer said, not the guessed 96.5%"); assert.equal(n.history()[0].est_grade, "965");
});
locked("E04 a doubt told with the weight is still known after the purity question", () => { const w = ask(shipped(seen("gold", "")), "10 กรัม มีเพชร"); w.text("A", "ทอง 18K"); assert.match(w.history()[0].status_reason, /ลูกค้าแจ้งว่ามีงานชุบ/); assert.equal(w.history()[0].ai_estimate_thb, undefined); });
locked("E05 the longest possible report still fits one Telegram message", () => { const long = "ก".repeat(500), w = ask(shipped(seen("gold", "750", { object_type: long, condition_notes: [long, long], check_points: [long, long], ...guess("750", "medium", long) }))); assert.ok(w.staff[0].length < 4096, String(w.staff[0].length)); });

// ---- item_id
locked("I01 every item has its own item_id, in state, report and history", () => {
  const w = shipped(seen("gold", "750")); ask(w); ask(w, "20 กรัม"); w.photo("B"); w.text("B", "5 กรัม");
  const ids = w.history().map((h) => h.item_id); assert.equal(new Set(ids).size, 3); for (const id of ids) assert.match(id, /^KR-20261228-[0-9a-f]{12}$/);
  assert.deepEqual([...w.db.__DS_HISTORY__.keys()], ids); assert.equal(w.state("A").item_id, ids[1]); assert.equal(w.state("B").item_id, ids[2]);
  w.staff.forEach((r, i) => assert.equal(line(second(r), "รหัสรายการ"), ids[i]));
});
locked("I02 more photos and the purity question stay with the same item", () => {
  const w = shipped(seen("gold", "")); w.photo("A"); const id = w.state("A").item_id; w.photo("A"); assert.equal(w.state("A").item_id, id); w.text("A", "10 กรัม"); assert.equal(w.state("A").item_id, id); w.text("A", "ทอง 18K"); assert.equal(w.history()[0].item_id, id);
});
locked("I03 a history record is written once: the same item cannot replace it", () => {
  const w = ask(shipped(seen("gold", "750"))), before = structuredClone(w.history()[0]); Object.assign(w.state("A"), { status: "waiting_weight", expires_ts: 9e9, last_mid: "" }); w.text("A", "99 กรัม"); assert.deepEqual(w.history(), [before]);
});
locked("I04 an item without an item_id never reaches the AI", () => { const w = shipped(seen("gold", "750")); w.photo("A"); delete w.state("A").item_id; w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 0); assert.equal(w.state("A").status, "handover"); });
unlocked("I05 the approval of one item cannot be used for another item or another customer", () => {
  const w = pilot(); w.photo("B"); w.text("B", "20 กรัม"); const [a, b] = w.buttons.map((x) => x.callback_data.split(":"));
  for (const data of [`ok:B:${a[2]}`, `ok:A:${b[2]}`, `ok:A:${a[2]}x`, "ok:A:", "ok:A", "ok::"]) { w.press({ callback_data: data }); assert.equal(quoted(w).length + quoted(w, "B").length, 0, data); }
  // the whole offer of item B copied over item A's state
  const mine = w.state("A"); for (const [k, x] of Object.entries(w.state("B"))) if (/^offer_|item_id/.test(k)) mine[k] = x;
  w.press({ callback_data: `ok:A:${b[2]}` }); assert.equal(quoted(w).length, 0); w.press({ callback_data: b.join(":") }); assert.equal(quoted(w, "B").length, 1);
});

// ---- who may approve
unlocked("P01 only a numeric Telegram id on the owner's list can approve", () => {
  for (const [approver_ids, from, yes] of [["777", 777, 1], ["1,777,2", 777, 1], [" 5 , 777 ", 777, 1], ["777", 77, 0], ["777", 7777, 0], ["1777", 777, 0], ["", 777, 0], [undefined, 777, 0], ["777", undefined, 0], ["777", "", 0], [",", "", 0], ["1,2", "1,2", 0], ["owner", "owner", 0], ["777", "@list", 0]]) {
    const w = pilot({ config: { approver_ids } }), n = w.sent.length; w.press(undefined, { from: from ?? null }); const name = JSON.stringify([approver_ids, from]);
    assert.equal(quoted(w).length, yes, name); if (!yes) { assert.equal(w.sent.length, n, name); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา: ผู้กดปุ่มไม่มีสิทธิ์อนุมัติ/, name); assert.equal(w.state("A").status, "awaiting_approval", name); assert.equal(w.history()[0].decision, undefined, name); }
  }
});
unlocked("P02 a name or username proves nothing, and the refusal does not block the real approver", () => {
  const w = pilot(); w.press(undefined, { from: 666, user: { username: "777", first_name: "owner", id_str: "777", is_bot: false } }); assert.equal(quoted(w).length, 0); assert.match(w.staff.at(-1), /ผู้กด \(Telegram ID\): 666/);
  w.press(undefined, { from: 888 }); assert.equal(quoted(w).length, 1); assert.equal(w.history()[0].approved_by, "888");
});
unlocked("P03 a right that was taken away after the report no longer counts", () => { const w = pilot(); config(w).approver_ids = "888"; w.press(); noPrice(w); assert.match(w.staff.at(-1), /ไม่มีสิทธิ์อนุมัติ/); });

// ---- the sealed edition
unlocked("S01 any change to the stored item after the report is refused", () => {
  for (const [k, x] of Object.entries({ offer_text: "99,999.00 บาท", offer_amount: 99999, offer_weight: 100, offer_metal: "silver", offer_grade: "965", offer_price: 700, offer_source: "customer", offer_price_record: "x", offer_snapshot: "x", offer_hash: "0".repeat(64), item_id: "KR-20261228-000000000000", offer_id: "x", page_id: "other" })) {
    const w = pilot(); w.state("A")[k] = x; w.press(); assert.equal(w.sent.length, 2, k); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา/, k); assert.equal(w.history()[0].decision, undefined, k);
  }
  for (const k of ["offer_snapshot", "offer_hash", "offer_weight", "offer_amount", "item_id"]) { const w = pilot(); delete w.state("A")[k]; w.press(); assert.equal(w.sent.length, 2, `${k} missing`); }
});
unlocked("S02 someone who can write the stores but has no key cannot make a new valid edition", () => {
  const w = pilot(), s = w.state("A"), [h] = w.history(), forged = s.offer_snapshot.replaceAll("6750", "99999").replaceAll("6,750.00", "99,999.00");
  for (const hash of [s.offer_hash, createHash("sha256").update(forged).digest("hex"), createHmac("sha256", "guess").update(forged).digest("hex")]) {
    Object.assign(s, { offer_snapshot: forged, offer_amount: 99999, offer_text: s.offer_text.replace("6,750.00", "99,999.00"), offer_hash: hash }); Object.assign(h, { offer_snapshot: forged, estimated_value: 99999, offer_hash: hash });
    w.press(); noPrice(w); assert.match(w.staff.at(-1), /ข้อมูลของรายการถูกแก้หลังออกรายงาน/);
  }
});
unlocked("S03 without a proper seal key nothing can be approved", () => { for (const approval_seal_secret of ["", undefined, "short"]) { const w = pilot({ config: { approval_seal_secret } }); w.press(); noPrice(w); assert.match(w.staff.at(-1), /ยังไม่ได้ตั้งกุญแจผนึก/); } });
unlocked("S04 history that is missing, changed or already decided is refused", () => {
  for (const [name, act, why] of [["deleted", (w) => w.db.__DS_HISTORY__.clear(), /ไม่พบประวัติ/], ["weight", (w, h) => { h.weight_grams = 11; }, /ประวัติของรายการไม่ตรง/], ["value", (w, h) => { h.estimated_value = 1; }, /ประวัติของรายการไม่ตรง/], ["customer", (w, h) => { h.psid = "B"; }, /ประวัติของรายการไม่ตรง/], ["metal", (w, h) => { h.metal_type = "silver"; }, /ประวัติของรายการไม่ตรง/], ["grade", (w, h) => { h.purity_grade = "965"; }, /ประวัติของรายการไม่ตรง/], ["snapshot", (w, h) => { h.offer_snapshot = "x"; }, /ประวัติของรายการไม่ตรง/], ["hash", (w, h) => { h.offer_hash = "x"; }, /ประวัติของรายการไม่ตรง/], ["purity", (w, h) => { h.purity_status = "x"; }, /ประวัติของรายการไม่ตรง/], ["decided", (w, h) => { h.decision = "APPROVED"; }, /มีผลอนุมัติแล้ว/], ["sealed", (w, h) => { h.approval_hash = "x"; }, /มีผลอนุมัติแล้ว/]]) {
    const w = pilot(); act(w, w.history()[0]); w.press(); noPrice(w); assert.match(w.staff.at(-1), why, name);
  }
});
unlocked("S05 deductions edited or broken after the report are refused; unchanged ones are applied", () => {
  for (const over of [{ fee_percent: 1 }, { fee_thb: 0 }, { fee_source: "other" }, { fee_approved_by: "someone" }, { fee_percent: undefined }, { fee_updated_at: undefined }, { fee_source: "test" }]) { const w = pilot({ config: FEE }); Object.assign(config(w), over); w.press(); assert.equal(w.sent.length, 2, JSON.stringify(over)); assert.match(w.staff.at(-1), /ส่วนหัก/); }
  const w = pilot({ config: FEE }); w.press(); assert.match(quoted(w)[0].text, /6,515\.00 บาท/); assert.equal(w.history()[0].estimated_value, 6515);
});
unlocked("S06 an approved record is locked: seal.mjs finds every later edit", () => {
  const w = pilot(); w.press(); const [h] = w.history(), key = SECRETS.approval_seal_secret;
  assert.equal(h.decision, "APPROVED"); assert.equal(approvalProblem(h, key), "");
  for (const [k, x] of Object.entries({ approved_by: "888", estimated_value: 7000, weight_grams: 11, metal_type: "silver", purity_grade: "965", psid: "B", item_id: "x", purity_status: "x", purity_source: "x", page_id: "x", approved_offer_id: "x", offer_snapshot: `${h.offer_snapshot} `, offer_hash: "x", approval_hash: "x", decision: "REJECTED" })) assert.notEqual(approvalProblem({ ...h, [k]: x }, key), "", k);
  assert.notEqual(approvalProblem(h, "another-key-another-key-another-key"), ""); assert.notEqual(approvalProblem(h, ""), ""); assert.notEqual(approvalProblem(undefined, key), "");
});
unlocked("S07 an approval that cannot be recorded or closed sends nothing", () => {
  const w = pilot(); w.fail.kairichy_metal_history = 281; w.press(); noPrice(w); assert.match(w.staff.at(-1), /บันทึกการอนุมัติไม่สำเร็จ/); w.fail = {}; w.press(); noPrice(w);
  const c = pilot(); c.fail.kairichy_precious_state = 276; c.press(); noPrice(c); assert.equal(c.history()[0].decision, undefined);
});
unlocked("S08 a replayed press after the item was reopened by hand is refused", () => { const w = pilot(), open = structuredClone(w.state("A")); w.press(); assert.equal(quoted(w).length, 1); w.db.__DS_STATE__.set("A", open); w.press(); assert.equal(quoted(w).length, 1); assert.match(w.staff.at(-1), /มีผลอนุมัติแล้ว/); });
locked("S09 shipped file: an item forged as CONFIRMED in the store is refused, no key", () => {
  for (const hash of [undefined, "x", "0".repeat(64)]) { const w = ask(shipped(seen("gold", "750"))); forge(w, "CONFIRMED"); w.state("A").offer_hash = hash; w.state("A").offer_snapshot = "x"; Object.assign(w.history()[0], { offer_hash: hash, offer_snapshot: "x", purity_status: "CONFIRMED" }); w.press({ callback_data: "ok:A:abc" }); noPrice(w); assert.ok(w.sent.every((m) => !m.text.includes("6,750"))); assert.match(w.staff.at(-1), /ถูกแก้หลังออกรายงาน/); }
});

// ---- AI budget
const HAIKU = 0.047; // baht for the simulated answer: (9,000 x 0.1 + 600 x 0.5) / 1e6 USD x 39.1 = 0.04692, rounded up
const budget = (over) => shipped(seen("gold", "750"), { config: over });
const stopped = (w, why, name) => { assert.equal(w.visionCalls.length, 0, name); assert.equal(w.state("A").status, "handover", name); assert.match(w.staff.at(-1), why, name); assert.match(w.staff.at(-1), /ไม่ได้เรียก AI/, name); assert.match(w.sent.at(-1).text, /ทีมงาน/, name); assert.equal(w.history().length, 0, name); };
locked("B01 every AI request is counted before it leaves, and the other settings stay", () => {
  const w = budget(), before = { ...config(w) }; ask(w); const c = config(w);
  assert.deepEqual([c.ai_day, c.ai_day_count, c.ai_month, c.ai_month_count, c.ai_month_thb], ["2026-12-28", 1, "2026-12", 1, HAIKU], "what it really cost, once the answer is in"); for (const k in before) assert.equal(c[k], before[k], k);
  w.fail.vision = () => { reserved = { ...config(w) }; return true; }; let reserved; ask(w); assert.deepEqual([reserved.ai_job_status, reserved.ai_day_count, reserved.ai_month_thb], ["RESERVED", 2, near(HAIKU + 99)], "already booked when the request leaves");
  assert.equal(config(w).ai_day_count, 2, "a failed request may still be billed"); assert.equal(config(w).ai_month_thb, near(HAIKU + 99)); assert.equal(w.visionCalls.length, 2);
  const p = budget(); p.photo("A"); p.photo("A"); p.text("A", "abc"); assert.equal(config(p).ai_day_count, undefined, "no request, no count");
});
locked("B02 the day limit stops the AI and staff take over; the next Bangkok day starts again", () => {
  const w = budget({ ai_limit_day: 3 }); for (const id of ["1", "2", "3", "4", "5"]) { w.photo(id); w.text(id, "10 กรัม"); }
  assert.equal(w.visionCalls.length, 3); assert.equal(w.history().length, 3); assert.match(w.staff.at(-1), /ครบจำนวนต่อวันแล้ว \(ไม่ได้เรียก AI\)/); assert.equal(config(w).ai_day_count, 3);
  w.now = new Date("2026-12-28T16:50:00Z"); ask(w); assert.equal(w.visionCalls.length, 3, "23:50 in Bangkok"); w.now = new Date("2026-12-28T17:01:00Z"); ask(w); assert.equal(w.visionCalls.length, 4); assert.deepEqual([config(w).ai_day, config(w).ai_day_count, config(w).ai_month_count], ["2026-12-29", 1, 4]);
});
locked("B03 month limits, by number and by baht, and the new month", () => {
  const used = (n, over) => budget({ ai_day: "2026-12-27", ai_day_count: 9, ai_month: "2026-12", ai_month_count: n, ai_month_thb: n * 2.5, ...over });
  stopped(ask(used(100)), /ครบจำนวนต่อเดือนแล้ว/); assert.equal(ask(used(99, { ai_month_thb: 99 * HAIKU })).visionCalls.length, 1); stopped(ask(used(99)), /เหลือไม่พอสำหรับรายการถัดไป/);
  stopped(ask(used(4, { ai_limit_month_thb: 108.9 })), /วงเงิน AI ของเดือนนี้เหลือไม่พอสำหรับรายการถัดไป/); assert.equal(ask(used(4, { ai_limit_month_thb: 109 })).visionCalls.length, 1);
  const w = used(100); w.now = new Date("2026-12-31T17:01:00Z"); for (const p of w.db.__DS_PRICING__.values()) p.updated_at = w.now; ask(w); assert.equal(w.visionCalls.length, 1); assert.deepEqual([config(w).ai_month, config(w).ai_month_count], ["2027-01", 1]);
});
locked("B04 missing, zero, negative or damaged settings mean no AI", () => {
  for (const k of ["ai_limit_day", "ai_limit_month", "ai_limit_month_thb"]) for (const x of [undefined, 0, -1]) stopped(ask(budget({ [k]: x })), /ยังไม่ได้ตั้งวงเงิน/, `${k} ${x}`);
  stopped(ask(budget({ ai_day: "2026-12-28", ai_day_count: -5 })), /ตัวนับการใช้ AI ผิดปกติ/); stopped(ask(budget({ ai_month: "2026-12", ai_month_count: -5 })), /ตัวนับการใช้ AI ผิดปกติ/);
  for (const thb of [undefined, 0, -1]) stopped(ask(budget({ ai_month: "2026-12", ai_month_count: 5, ai_month_thb: thb })), /ตัวนับการใช้ AI ผิดปกติ/, `baht ${thb}`);
});
locked("B05 the store can lower the approved ceilings, never raise them", () => {
  assert.deepEqual(AI_CEILING, { ai_limit_day: 10, ai_limit_month: 100, ai_limit_month_thb: 300 });
  const high = { ai_limit_day: 1e6, ai_limit_month: 1e6, ai_limit_month_thb: 1e6 };
  stopped(ask(budget({ ...high, ai_day: "2026-12-28", ai_day_count: 10, ai_month: "2026-12", ai_month_count: 10, ai_month_thb: 25 })), /ต่อวัน/); stopped(ask(budget({ ...high, ai_month: "2026-12", ai_month_count: 100, ai_month_thb: 250 })), /ต่อเดือน/); stopped(ask(budget({ ...high, ai_month: "2026-12", ai_month_count: 50, ai_month_thb: 298 })), /เหลือไม่พอ/);
});
locked("B06 a request that cannot be counted is not sent", () => { const w = budget(); w.photo("A"); w.fail.kairichy_precious_config = true; w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 0); const last = w.staff.slice(-3); assert.match(last[0], /จดก่อนเริ่มดูแลข้อความไม่สำเร็จ/); assert.match(last[1], /จองวงเงิน AI ไม่สำเร็จ จึงไม่เรียก AI/); assert.match(last[2], /ลบบันทึกเมื่อจบรอบไม่สำเร็จ/); assert.equal(w.state("A").status, "handover"); });
locked("B07 even when the state store fails and the customer repeats, one item is one request", () => { const w = budget({ ai_limit_day: 3 }); w.photo("A"); w.fail.kairichy_precious_state = true; for (let i = 0; i < 8; i++) w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 0, "no turn, no request"); assert.equal(config(w).ai_day_count, undefined);
  const v = budget({ ai_limit_day: 3 }); v.photo("A"); v.fail.module = 49; for (let i = 0; i < 8; i++) v.text("A", "10 กรัม"); assert.equal(v.visionCalls.length, 1); assert.equal(config(v).ai_day_count, 1); });
locked("B08 the amount reserved per request covers its worst case, and the ceilings stay inside the approved money", () => {
  // published prices in USD per million tokens (input, output); 4,784 tokens is the most one photo can cost; 34 THB/USD; +15% for fees and rounding
  const PRICE_USD = { "anthropic/claude-haiku-5.5": [0.1, 0.5], "anthropic/claude-sonnet-5.6": [2, 10] };
  const w = budget(); w.photo("A", 3); w.text("A", "10 กรัม"); const [b] = w.visionCalls; assert.equal(b.messages[1].content.length, 3);
  const input = 3 * 4784 + Buffer.byteLength(JSON.stringify([b.messages[0], b.response_format])) / 2;
  const thb = b.models.reduce((sum, m) => sum + (input * PRICE_USD[m][0] + b.max_tokens * PRICE_USD[m][1]) / 1e6, 0) * 34 * 1.15;
  assert.ok(thb <= AI_EXPECTED_THB, `worst case ${thb.toFixed(2)} THB`); assert.ok(AI_CEILING.ai_limit_month * AI_EXPECTED_THB <= AI_CEILING.ai_limit_month_thb); assert.ok(AI_EXPECTED_THB < AI_RESERVE_THB);
});
const HOLD = new World().scenario.modules.find((m) => m.label === "พักบอทกับลูกค้ารายนี้ 30 นาที").id; // N1: written only after a state could not be read
locked("B09 one way to the AI: a single module, right behind the counter, behind the limit check", () => {
  const mods = new World().scenario.modules, ai = mods.filter((m) => /open-router|anthropic|openai|gemini/i.test(m.module)); assert.deepEqual(ai.map((m) => [m.id, m.follows]), [[31, 290]]);
  const gate = mods.find((m) => m.id === 491); const inTime = mods.find((m) => m.id === 290).parent; assert.deepEqual([inTime.kind, inTime.index, mods.find((m) => m.id === inTime.moduleId).follows], ["route", 1, 491]); assert.deepEqual([gate.config.parameters.datastore, gate.config.mapper.overwrite], ["__DS_STATE__", false]); assert.deepEqual([gate.parent.moduleId, gate.parent.kind], [7, "route"]); assert.equal(gate.filter.conditions.length, 1); for (const all of gate.filter.conditions) assert.ok(all.some((c) => /ai_items/.test(c.a) && c.o === "text:equal" && c.b === "false") && all.some((c) => /ai_limit_month_thb/.test(c.a) && c.o === "text:equal" && c.b === ""));
  const CALC = mods.find((m) => m.id > 400 && m.label === "ปิดยอดจอง AI: FAILED").id; // the calculation failed after a paid answer
  const settle = () => ["ai_job_status", "ai_job_actual_thb", "ai_items", "ai_hold", "ai_month_thb", "ai_month_left_thb"];
  const NOTE = ["run_open", "run_open_mid"], by = (label) => { const found = mods.filter((m) => m.label === label); assert.equal(found.length, 1, label); return found[0].id; };
  assert.deepEqual(mods.filter((m) => m.module.startsWith("datastore:") && /Add|Update|Delete/.test(m.module) && m.config.parameters.datastore === "__DS_CONFIG__").map((m) => [m.id, m.config.mapper.upsert, Object.keys(m.config.mapper.data)]).sort((x, y) => x[0] - y[0]), [
    [290, false, ["ai_day", "ai_day_count", "ai_month", "ai_month_count", "ai_items", "ai_items_prev", "ai_job_item", "ai_job_request", "ai_job_psid", "ai_job_status", "ai_job_at", "ai_job_reserved_thb", "ai_job_actual_thb", "ai_month_thb", "ai_month_left_thb"]],
    [326, false, [...NOTE, "ai_job_status", "ai_hold", "ai_items", "ai_items_prev"]], ...[360, 362, 364, 366, 368, CALC].map((id) => [id, false, settle(id)]), [HOLD, false, ["read_hold_psids", "read_hold_until_ts"]],
    [by("ปิดข้อความค้างที่แจ้งแล้ว และพักบอทกับลูกค้ารายนี้ 30 นาที"), false, [...NOTE, "run_broken_mid", "read_hold_psids", "read_hold_until_ts"]], [by("ปิดบันทึกของรายการ AI ที่แจ้งแล้ว"), false, [...NOTE, "run_broken_mid"]], [by("จดว่ากำลังดูแลข้อความนี้"), false, NOTE], [by("ดูแลข้อความนี้จบแล้ว"), false, NOTE], [by("จดว่ากำลังแจ้งงาน AI ที่ยังไม่ปิด"), false, [...NOTE, "run_broken_mid"]], [by("ปิดบันทึกของงาน AI ที่แจ้งแล้ว"), false, NOTE]].sort((x, y) => x[0] - y[0]), "nothing else in the config is ever written by the flow");
  const history = mods.filter((m) => m.config?.parameters?.datastore === "__DS_HISTORY__" && /Add|Update|Delete/.test(m.module)); assert.deepEqual(history.map((m) => [m.id, m.config.mapper.overwrite ?? null]).sort((x, y) => x[0] - y[0]), [[44, false], [64, false], [281, null], [324, null], [mods.find((m) => m.config?.mapper?.data?.delivery === "send_unconfirmed").id, null]]);
});

// ---- the queue: one item at a time (run-settings.json: sequential). The owner's cases of 2026-12-28
const ids = (n) => Array.from({ length: n }, (_, i) => `C${i + 1}`);
const grams = (id) => 10 + Number(id.slice(1)) / 10; // every customer another weight, so a mix-up shows
// n customers send their photo, then their weight, all before the first run has started
const crowd = (n, opt = {}, prepare = () => {}) => {
  const w = shipped(seen("gold", "750"), opt); w.aiSeconds = 20; prepare(w); w.queue = [];
  for (const id of ids(n)) w.photo(id); for (const id of ids(n)) w.text(id, `${grams(id)} กรัม`); return w;
};
const asked = (w) => w.visionCalls.map((b) => /cdn\.test\/([^/]+)\//.exec(JSON.stringify(b.messages[1]))[1]);
const own = (w, list) => { // photo, weight, report, history and notice of every item belong together
  for (const id of list) {
    const s = w.state(id), h = w.history().filter((x) => x.psid === id), r = w.staff.filter((t) => t.includes(s.item_id)); assert.equal(h.length, 1, id); assert.equal(r.length, 1, id);
    assert.deepEqual([h[0].item_id, h[0].request_id, h[0].weight_grams], [s.item_id, s.request_id, grams(id)]); assert.ok(r[0].includes(s.request_id) && r[0].includes(id) && r[0].includes(`${grams(id)}`), id); const [b, ...more] = w.visionCalls.filter((x, i) => asked(w)[i] === id); assert.equal(more.length, 0, id); assert.deepEqual([...new Set(JSON.stringify(b.messages[1]).match(/cdn\.test\/[^/]+/g))], [`cdn.test/${id}`]);
  }
  assert.equal(new Set(list.map((id) => w.state(id).item_id)).size, list.length); assert.equal(new Set(list.map((id) => w.state(id).request_id)).size, list.length);
};
const book = (w) => { const c = config(w); return [c.ai_job_status, c.ai_day_count, c.ai_month_thb, c.ai_month_left_thb]; };
// what the owner does after looking the request up at OpenRouter: the real cost in place of the reservation, then open again
const reopen = (w, real = HAIKU) => { const c = config(w); c.ai_month_thb = near(c.ai_month_thb - 99 + real); c.ai_hold = ""; };
const toStaff = (w, list, why) => { for (const id of list) { assert.equal(w.state(id).status, "handover", id); assert.match(w.state(id).handover_reason, why, id); assert.ok(w.staff.some((t) => t.includes(w.state(id).item_id)), id); assert.ok(w.sent.some((m) => m.to === id && /ทีมงาน/.test(m.text)), id); } };
const near = (n) => Number(n.toFixed(4));
for (const n of [5, 10]) locked(`Q0${n === 5 ? 1 : 2} ${n} customers at once: in order of arrival, never two AI requests at a time, nothing mixed up`, () => {
  const w = crowd(n).flush(); assert.equal(w.aiMax, 1); assert.deepEqual(asked(w), ids(n)); assert.deepEqual(w.order, ids(n).map((id) => w.state(id).request_id)); own(w, ids(n));
  assert.deepEqual(book(w), ["DONE", n, near(n * HAIKU), near(300 - n * HAIKU)]); for (const id of ids(n)) noPriceTo(w, id); assert.equal(w.buttons.length, 0);
});
const noPriceTo = (w, id) => assert.equal(quoted(w, id).length, 0);
locked("Q03 the setting is what does it: the same five without sequential processing send one request, and staff get the other four", () => {
  assert.deepEqual(RUN_SETTINGS, { autoCommit: true, sequential: true, dlq: false, confidential: true });
  const w = crowd(5), q = w.queue; w.queue = q.slice(0, 5); w.flush(); w.queue = q.slice(5); w.flush({ sequential: false }); assert.equal(w.aiMax, 1); assert.equal(w.visionCalls.length, 1); assert.deepEqual(book(w), ["DONE", 1, HAIKU, near(300 - HAIKU)]); toStaff(w, ids(5).filter((id) => id !== asked(w)[0]), /มีงาน AI อื่นใช้ลำดับนี้อยู่/);
});
locked("Q04 the same message delivered again, at once or later: one request, one count, one report", () => {
  const w = shipped(seen("gold", "750")); w.queue = []; w.photo("C1"); w.text("C1", "10.1 กรัม"); const [photo, text] = w.queue; w.queue.push(text, photo, text, photo); w.flush();
  assert.equal(w.visionCalls.length, 1); own(w, ["C1"]); assert.deepEqual(book(w), ["DONE", 1, HAIKU, near(300 - HAIKU)]); assert.equal(w.state("C1").status, "staff_review", "the item is not opened again"); assert.equal(w.sent.length, 2);
  w.now = new Date(w.now.getTime() + 3 * 3600e3); w.deliver(text).deliver(photo).deliver(text); assert.equal(w.visionCalls.length, 1); assert.equal(config(w).ai_day_count, 1);
});
locked("Q05 the photo delivered again while the weight is awaited is not a second photo", () => {
  const w = shipped(seen("gold", "750")); w.queue = []; w.photo("C1"); w.text("C1", "สวัสดี"); const [photo] = w.queue; w.queue.push(photo); w.text("C1", "10.1 กรัม"); w.flush();
  assert.equal(w.visionCalls[0].messages[1].content.filter((x) => x.type === "image_url").length, 1); own(w, ["C1"]);
});
locked("Q06 AI timeout: the cost is unknown, so the whole reservation stays; after the second one the AI stops for everybody and staff get the rest, in order", () => {
  const w = crowd(5); w.fail.vision = (n) => n === 2 || n === 3; w.flush(); assert.equal(w.aiMax, 1); assert.deepEqual(asked(w), ["C1", "C2", "C3"]); own(w, ["C1"]);
  assert.equal(w.state("C2").status, "handover"); assert.match(w.state("C2").handover_reason, /^วิเคราะห์ภาพไม่สำเร็จ และยืนยันต้นทุนไม่ได้/); assert.equal(w.history().filter((h) => h.psid === "C2").length, 0); toStaff(w, ["C4", "C5"], /หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจ/);
  assert.deepEqual(book(w), ["FAILED", 3, near(HAIKU + 198), near(102 - HAIKU)]); w.text("C2", "10.2 กรัม"); assert.equal(w.visionCalls.length, 3); assert.equal(config(w).ai_day_count, 3);
  w.fail = {}; reopen(w); reopen(w); w.photo("C6"); w.text("C6", "10.6 กรัม"); assert.equal(w.visionCalls.length, 4); assert.deepEqual(book(w), ["DONE", 4, near(4 * HAIKU), near(300 - 4 * HAIKU)]);
});
locked("Q07 Make breaks off in the middle of the queue: staff are told, the queue goes on without the AI, nothing is asked again", () => {
  for (const [id, when, calls] of [[290, "after", 1], [31, "before", 1], [31, "after", 2], [44, "before", 2], [44, "after", 2], [47, "after", 2]]) {
    const name = `${when} ${id}`, w = crowd(5); // the second customer's run
    const step = w.flush.bind(w); w.stop = null; const q = w.queue; w.queue = q.slice(0, 6); step(); w.stop = { id, when }; w.queue = q.slice(6); step();
    assert.equal(w.stop, null, name); assert.equal(w.aiMax, 1, name); assert.equal(w.visionCalls.length, calls, name); own(w, ["C1"]); toStaff(w, ["C3", "C4", "C5"], /ยังไม่จบหรือไม่รู้ผล|หยุดใช้ AI ไว้/);
    assert.equal(w.state("C2").status, "waiting_weight", name); const alarms = w.staff.filter((t) => /หยุดกลางคัน/.test(t)); assert.equal(alarms.length, 1, name); assert.ok(alarms[0].includes(w.state("C2").item_id) && alarms[0].includes("PSID: C2"), name);
    assert.deepEqual(book(w), ["RESERVED", 2, near(HAIKU + 99), near(201 - HAIKU)], name);
    w.text("C2", "10.2 กรัม"); assert.equal(w.visionCalls.length, calls, name); assert.equal(config(w).ai_day_count, 2, name); assert.equal(w.state("C2").status, "handover", name);
    const saved = id === 47 || (id === 44 && when === "after"); assert.match(w.staff.at(-1), saved ? /ทำต่อจากผลเดิม/ : /ไม่มีผลที่ตรงกับคำขอนั้น จึงไม่เรียกซ้ำ/, name); assert.match(w.staff.at(-1), new RegExp(`คำขอเดิม: RQ-20261228-[0-9a-f]{12} \\| สถานะการเรียก AI: LOST`), name); if (saved) assert.match(w.staff.at(-1), /เกรด 750 \| น้ำหนักที่ใช้ 10\.2/, name); noPriceTo(w, "C2");
    w.minutes(42); w.text("Z", "สวัสดี"); assert.deepEqual(book(w), ["LOST", 2, near(HAIKU + 99), near(201 - HAIKU)], name);
    reopen(w); w.photo("C6"); w.text("C6", "10.6 กรัม"); own(w, ["C1", "C6"]); w.text("C2", "10.2 กรัม"); assert.equal(w.visionCalls.length, calls + 1, name);
  }
});
locked("Q08 a run that breaks off after the item was closed asks nothing again and blocks nobody", () => {
  const w = crowd(3), q = w.queue; w.stop = { id: 49, when: "after" }; w.flush(); assert.equal(w.visionCalls.length, 3); assert.deepEqual(asked(w), ids(3)); own(w, ids(3)); assert.equal(q.length, 6); assert.equal(config(w).ai_day_count, 3);
  const v = shipped(seen("gold", "750")); v.photo("A"); v.stop = { id: 31, when: "before" }; v.text("A", "10 กรัม"); for (let i = 0; i < 4; i++) v.text("B", "สวัสดี"); // nobody else needs the AI: told once, closed as LOST, money kept
  assert.equal(v.staff.length, 1); assert.match(v.staff[0], /หยุดกลางคัน/); assert.deepEqual(book(v), ["RESERVED", 1, 99, 201]);
  v.minutes(42); for (let i = 0; i < 4; i++) v.text("B", "สวัสดี"); assert.equal(v.staff.length, 2); assert.match(v.staff[1], /รายการก่อนหน้าหยุดกลางคัน/); assert.deepEqual(book(v), ["LOST", 1, 99, 201]);
});
locked("Q09 not enough money for the next item: the AI stops, staff get the item with the reason, the queue goes on", () => {
  const w = crowd(5, { config: { ai_month: "2026-12", ai_month_count: 20, ai_month_thb: 200.88 } }).flush(); // 99 must stay free: enough for one request at a time, until the real costs eat it
  const n = w.visionCalls.length; assert.equal(n, 3); assert.deepEqual(asked(w), ["C1", "C2", "C3"]); own(w, ["C1", "C2", "C3"]); assert.ok(config(w).ai_month_thb <= 300);
  for (const id of ["C4", "C5"]) { assert.equal(w.state(id).status, "handover"); assert.match(w.state(id).handover_reason, /เหลือไม่พอสำหรับรายการถัดไป \(ไม่ได้เรียก AI\)/); assert.equal(w.staff.filter((t) => t.includes(w.state(id).item_id) && /เหลือไม่พอ/.test(t)).length, 1); }
  assert.equal(config(w).ai_day_count, 3);
});
locked("Q10 the day limit in a crowd: ten are appraised, the eleventh and twelfth go to staff", () => {
  const w = crowd(12).flush(); assert.equal(w.aiMax, 1); assert.deepEqual(asked(w), ids(10)); assert.equal(config(w).ai_day_count, 10); for (const id of ["C11", "C12"]) assert.match(w.state(id).handover_reason, /ครบจำนวนต่อวัน/);
});
locked("Q11 whichever module of one run fails, the others keep their turn and the run ends by itself", () => {
  const used = [290, 31, 32, 41, 43, 44, 47, 48, 49, 360]; for (const id of used) {
    const w = crowd(3), q = w.queue; w.queue = q.slice(0, 4); w.flush(); w.fail.module = id; w.queue = q.slice(4, 5); w.flush(); w.fail = {}; w.queue = q.slice(5); w.flush();
    assert.equal(w.aiMax, 1, `${id}`); const unsure = [290, 360].includes(id); // booking or settling failed: nothing is in the books, so C3 goes to staff (no answer, 31, is the first unknown cost of the month: the AI goes on)
    assert.deepEqual(asked(w).filter((x) => x !== "C2"), unsure ? ["C1"] : ["C1", "C3"], `${id}`); own(w, unsure ? ["C1"] : ["C1", "C3"]); if (unsure) toStaff(w, ["C3"], /ไม่เรียก AI|ไม่ได้เรียก AI/); noPriceTo(w, "C2");
    // a Telegram message that cannot be sent cannot be reported by Telegram: the item is then found in the history and as staff_review
    if (id === 47) assert.deepEqual([w.staff.length, w.state("C2").status, w.history().filter((h) => h.psid === "C2").length], [2, "staff_review", 1]); else assert.ok(w.staff.length >= 3, `${id}`); noPriceTo(w, "C2"); assert.ok(asked(w).filter((x) => x === "C2").length <= 1);
  }
});
locked("Q12 every module that can fail is caught, module numbers are unique, and no run waits or loops", () => {
  const mods = new World().scenario.modules; assert.equal(new Set(mods.map((m) => m.id)).size, mods.length); const caught = new Set(mods.filter((m) => m.parent?.kind === "errorHandler").map((m) => m.parent.moduleId));
  assert.deepEqual(mods.filter((m) => !m.module.startsWith("builtin:") && !caught.has(m.id)).map((m) => m.id), [1, 10], "the webhook itself and the answer to Meta's check"); assert.ok(!mods.some((m) => /Sleep|Repeater|Break/i.test(m.module)));
});
locked("Q13 what is booked is what the answer cost; an answer without a usable count keeps the reservation", () => {
  const cost = (model, usage) => { const w = shipped(seen("gold", "750")); w.model = model; const call = w.call.bind(w); w.call = (m, ctx) => { const out = call(m, ctx); if (m.id === 31 && usage) out.body.usage = usage; return out; }; ask(w); const c = config(w); assert.equal(c.ai_job_actual_thb, c.ai_month_thb === 99 ? 0 : c.ai_month_thb, "0 = not known"); assert.equal(near(c.ai_month_thb + c.ai_month_left_thb), 300); return c.ai_month_thb; };
  assert.equal(cost("anthropic/claude-haiku-5.5"), HAIKU); assert.equal(cost("anthropic/claude-sonnet-5.6"), 0.9384); assert.equal(cost("somebody/new-model"), 0.9384, "unknown = dearest");
  for (const usage of [{}, { prompt_tokens: 0, completion_tokens: 0 }, { prompt_tokens: 9000 }]) assert.equal(cost("anthropic/claude-haiku-5.5", usage), 99);
});
locked("Q14 an unreadable answer is booked, handed over and not asked again", () => {
  const w = shipped("not json"); ask(w); assert.deepEqual(book(w), ["FAILED", 1, HAIKU, near(300 - HAIKU)]); assert.equal(w.state("A").status, "handover"); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 1);
});
locked("Q15 an item stays claimed over midnight", () => {
  const w = shipped(seen("gold", "750")); w.now = new Date("2026-12-28T16:55:00Z"); w.photo("A"); w.fail.module = 49; w.text("A", "10 กรัม"); w.now = new Date("2026-12-28T17:05:00Z"); w.text("A", "10 กรัม"); w.fail = {}; w.photo("B"); w.text("B", "10 กรัม"); w.text("A", "10 กรัม");
  assert.deepEqual(asked(w), ["A", "B"]); assert.deepEqual([config(w).ai_day, config(w).ai_day_count], ["2026-12-29", 1]);
});
locked("Q17 several customers in one delivery from Meta: the first is served, staff are told about the others", () => {
  const m = (id, message) => ({ sender: { id }, recipient: { id: "__PAGE_ID__" }, message }), send = (entry) => { const w = shipped(seen("gold", "750")); w.meta({ object: "page", entry }); return w; };
  const two = (b) => [[{ id: "__PAGE_ID__", messaging: [m("A", { mid: "x1", text: "รับซื้อทองไหม" }), m("B", b)] }], [{ id: "__PAGE_ID__", messaging: [m("A", { mid: "x1", text: "รับซื้อทองไหม" })] }, { id: "__PAGE_ID__", messaging: [m("B", b)] }]];
  for (const entry of two({ mid: "x2", text: "10 กรัม" })) { const w = send(entry); assert.deepEqual(w.sent.map((x) => x.to), ["A"]); assert.equal(w.staff.length, 1); assert.match(w.staff[0], /ไม่ได้อ่าน 1 รายการ/); assert.equal(line(w.staff[0], "PSID ที่ต้องตรวจ"), "B"); }
  for (const entry of two({ mid: "x2", text: "ok", is_echo: true })) assert.equal(send(entry).staff.length, 0, "our own message");
});
locked("Q18 one customer, two pieces: two item numbers and two request numbers", () => {
  const w = shipped(seen("gold", "750")); ask(w); ask(w, "20 กรัม"); const h = w.history(); assert.equal(h.length, 2); assert.deepEqual(h.map((x) => x.weight_grams), [10, 20]);
  for (const k of ["item_id", "request_id"]) assert.equal(new Set(h.map((x) => x[k])).size, 2, k); assert.deepEqual(w.order, h.map((x) => x.request_id)); for (const x of h) assert.match(x.request_id, /^RQ-20261228-[0-9a-f]{12}$/);
});
unlocked("Q16 the approval names one item, one request and one edition; another customer's button or item is refused", () => {
  const w = world(seen("gold", "750"), { mode: PILOT }); w.photo("A"); w.text("A", "10 กรัม"); w.photo("B"); w.text("B", "20 กรัม"); const [a, b] = w.buttons; assert.equal(w.buttons.length, 2);
  const [, , offerA] = a.callback_data.split(":"), [, , offerB] = b.callback_data.split(":"); w.press({ callback_data: `ok:B:${offerA}` }); w.press({ callback_data: `ok:A:${offerB}` }); noPriceTo(w, "A"); noPriceTo(w, "B");
  const keep = w.state("A").request_id; w.state("A").request_id = w.state("B").request_id; w.press(a); noPriceTo(w, "A"); w.state("A").request_id = keep; w.press(a); assert.equal(quoted(w, "A").length, 1); noPriceTo(w, "B");
});

// ---- corrective audit of 2026-12-28: money
const clean = (w) => { const c = config(w); return Object.entries(c.ai_items ? { all: c.ai_items } : {}).flatMap(([, x]) => x.split("|").filter(Boolean)); };
locked("R01 whatever one answered request costs, up to both models filled to the brim, the month never passes 300 baht", () => {
  const brim = MODELS.reduce((sum, m) => { const [i, o] = m.includes("haiku") ? [0.5, 2.5] : AI_USD[m.split("/")[1]]; return sum + (1e6 * i + 2000 * o) / 1e6; }, 0) * THB_PER_USD; assert.ok(brim <= AI_RESERVE_THB, `${brim}`);
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 12; round++) {
    const w = shipped(seen("gold", "750"), { config: { ai_limit_day: 10, ai_month: "2026-12", ai_month_count: 1, ai_month_thb: Number((190 + random() * 12).toFixed(4)) } });
    let bill = config(w).ai_month_thb; // what OpenRouter really charges, also for answers that never came back
    for (let i = 0; i < 12; i++) {
      const kind = random(), real = kind > 0.6 ? (random() * AI_RESERVE_THB) / THB_PER_USD - 0.00001 : 0.001, before = w.visionCalls.length; w.fail.vision = random() < 0.2; w.stop = random() < 0.2 ? { id: [31, 360][i % 2], when: ["after", "before"][i % 2] } : null; w.usage = { prompt_tokens: 9000, completion_tokens: 600, cost: random() < 0.2 ? undefined : Math.max(real, 0.0001) };
      if (random() > 0.5) config(w).ai_hold = ""; w.photo(`U${i}`); w.text(`U${i}`, "10 กรัม"); w.stop = null; const c = config(w); if (w.visionCalls.length > before) bill += Math.max(real, 0.0001) * THB_PER_USD;
      assert.ok(bill <= c.ai_month_thb + 0.001, `${round}/${i}: billed ${bill}, booked ${c.ai_month_thb}`);
      assert.ok(c.ai_month_thb <= 300, `${round}/${i}: ${c.ai_month_thb}`); assert.ok(c.ai_month_left_thb === undefined || c.ai_month_left_thb >= 0);
    }
  }
});
locked("R02 the last allowed request may cost the most there is and still fits; a hundredth later nothing is sent", () => {
  const at = (thb) => { const w = budget({ ai_month: "2026-12", ai_month_count: 1, ai_month_thb: thb }); w.usage = { prompt_tokens: 9000, completion_tokens: 600, cost: 98.99 / THB_PER_USD }; return ask(w); };
  const w = at(201); assert.equal(w.visionCalls.length, 1); assert.ok(config(w).ai_month_thb > 299.9 && config(w).ai_month_thb <= 300); stopped(at(201.01), /เหลือไม่พอสำหรับรายการถัดไป/);
});
locked("R03 an answer dearer than expected is booked in full and closes the AI until the owner clears it", () => {
  const w = budget(); w.usage = { prompt_tokens: 9000, completion_tokens: 600, cost: 0.1 }; ask(w); assert.equal(config(w).ai_month_thb, 3.91); assert.match(config(w).ai_hold, /สูงกว่ายอดที่คาดไว้/); assert.equal(w.history().length, 1, "the paid answer is still used");
  w.photo("B"); w.text("B", "10 กรัม"); assert.equal(w.visionCalls.length, 1); assert.match(w.staff.at(-1), /หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจ.*ไม่ได้เรียก AI/); config(w).ai_hold = ""; w.usage = undefined; w.photo("C"); w.text("C", "10 กรัม"); assert.equal(w.visionCalls.length, 2); assert.equal(config(w).ai_hold, "OK");
  const bad = budget(); bad.vision = "not json"; bad.usage = { prompt_tokens: 9000, completion_tokens: 600, cost: 0.1 }; ask(bad); assert.match(config(bad).ai_hold, /สูงกว่ายอดที่คาดไว้/, "also when the answer cannot be read");
});
locked("R04 the model that answered must be on the approved price list; its name is read from the answer", () => {
  const run = (model, usage) => { const w = budget(); w.model = model; w.usage = usage; ask(w); return { ...config(w), ai_hold: config(w).ai_hold ?? "" }; };
  for (const m of ["anthropic/claude-haiku-5.5", "claude-haiku-5-5", "anthropic/claude-haiku-5.5-20261201", "Anthropic/Claude-Haiku-5.5"]) assert.deepEqual([run(m).ai_month_thb, run(m).ai_hold], [HAIKU, "OK"], m);
  assert.deepEqual([near(run("anthropic/claude-sonnet-5.6").ai_month_thb), run("anthropic/claude-sonnet-5.6").ai_hold], [0.9384, "OK"]);
  for (const m of ["anthropic/claude-haiku-6", "somebody/new-model", ""]) { const c = run(m); assert.equal(near(c.ai_month_thb), 0.9384, m); assert.match(c.ai_hold, /ไม่อยู่ในรายการราคา/, m); }
  assert.equal(run("anthropic/claude-haiku-5.5", { prompt_tokens: 9000, completion_tokens: 600, cost: 0.002 }).ai_month_thb, 0.0782, "what OpenRouter charged, when that is more"); assert.equal(run("anthropic/claude-haiku-5.5", { prompt_tokens: 9000, completion_tokens: 600, cost: 0.0001 }).ai_month_thb, HAIKU, "never less than the tokens cost");
});
locked("R05 the request names only the approved models and forbids a dearer price", () => {
  const w = ask(budget()), [b] = w.visionCalls; assert.deepEqual(b.models, ["anthropic/claude-haiku-5.5", "anthropic/claude-sonnet-5.6"]); assert.deepEqual(MODELS.map((m) => m.split("/")[1]), Object.keys(AI_USD)); assert.equal(b.model, undefined);
  assert.deepEqual(b.provider.max_price, { prompt: 2, completion: 10 }); assert.deepEqual([AI_MAX_PRICE.prompt, AI_MAX_PRICE.completion], [0, 1].map((i) => Math.max(...Object.values(AI_USD).map((x) => x[i])))); assert.equal(b.max_tokens, 2000);
});
locked("R06 a request that runs past the end of the month is settled in the month that reserved it", () => {
  const w = budget({ ai_month: "2026-12", ai_month_count: 3, ai_month_thb: 50 }); w.now = new Date("2026-12-31T16:59:50Z"); for (const p of w.db.__DS_PRICING__.values()) p.updated_at = w.now; w.photo("A"); w.aiSeconds = 60; w.text("A", "10 กรัม");
  assert.deepEqual([config(w).ai_month, config(w).ai_month_count, config(w).ai_month_thb], ["2026-12", 4, 50 + HAIKU]); w.photo("B"); w.text("B", "10 กรัม"); assert.deepEqual([config(w).ai_month, config(w).ai_month_count, config(w).ai_month_thb], ["2027-01", 1, HAIKU]);
  assert.match(config(w).ai_items_prev, /:DONE\|/); assert.doesNotMatch(config(w).ai_items, new RegExp(w.visionCalls.length === 2 ? "KR-20261231-.*KR-20261231-" : "never"));
});

// ---- corrective audit: recovery
const AI_PATH = [6, 491, 290, 31, 32, 41, 42, 43, 44, 47, 360, 48, 49];
locked("R07 a run stopped before or after any module, then everything delivered again: never a second request, money never under-booked", () => {
  const seenIds = new Set(new World().scenario.modules.map((m) => m.id)); let tried = 0;
  for (const id of AI_PATH.filter((x) => seenIds.has(x))) for (const when of ["before", "after"]) {
    const name = `${when} ${id}`, w = shipped(seen("gold", "750")); w.queue = []; w.photo("A"); w.text("A", "10 กรัม"); const [photo, text] = w.queue; w.queue = null; w.deliver(photo); w.stop = { id, when }; w.deliver(text); if (w.stop) { w.stop = null; } else tried++;
    const sent = w.visionCalls.length; w.deliver(text); w.text("A", "10 กรัม"); w.deliver(photo); w.deliver(text); w.now = new Date("2026-12-30T05:00:00Z"); w.deliver(photo); w.deliver(text); w.text("A", "10 กรัม");
    assert.ok(w.visionCalls.length <= 1, `${name}: ${w.visionCalls.length} requests`); if (sent) assert.equal(w.visionCalls.length, sent, name); assert.ok(near(config(w).ai_month_thb ?? 0) >= w.visionCalls.length * HAIKU, name);
    const list = clean(w); assert.equal(new Set(list.map((x) => x.split(":")[0])).size, list.length, name); for (const x of list) assert.match(x, /^KR-20261228-[0-9a-f]{12}:RQ-20261228-[0-9a-f]{12}:(DONE|FAILED|LOST)$/, name); noPrice(w);
  }
  assert.ok(tried >= 20, `${tried} stops`);
});
locked("R08 the list says which request asked about which item, and how it ended", () => {
  const w = crowd(4); w.fail.vision = (n) => n === 2; w.flush(); const c = config(w); assert.equal(clean(w).length, 4); assert.equal(clean(w)[0], `${w.state("C1").item_id}:${w.state("C1").request_id}:DONE`);
  assert.match(clean(w)[1], new RegExp(`^${w.state("C2").item_id}:RQ-.*:UNKNOWN$`)); assert.ok(clean(w)[3].includes(c.ai_job_request)); assert.deepEqual(clean(w).map((x) => x.split(":")[2]), ["DONE", "UNKNOWN", "DONE", "DONE"]); own(w, ["C1", "C3", "C4"]);
  const v = shipped(seen("gold", "750")); v.photo("A"); v.stop = { id: 31, when: "before" }; v.text("A", "10 กรัม"); assert.match(clean(v)[0], /:RESERVED$/); v.photo("Z"); assert.match(clean(v)[0], /:RESERVED$/, "young: may be at work"); v.minutes(42); v.photo("B"); assert.match(clean(v)[0], /:LOST$/); reopen(v, 0.01); v.text("B", "20 กรัม"); assert.deepEqual(clean(v).map((x) => x.split(":")[2]), ["LOST", "DONE"]);
});
locked("R09 a stored result of another request or another item is never shown as this item's result", () => {
  for (const [field, value] of [["request_id", "RQ-20261228-000000000000"], ["request_id", undefined], ["item_id", "KR-20261228-000000000000"]]) {
    const w = shipped(seen("gold", "750")); w.photo("A"); w.stop = { id: 44, when: "after" }; w.text("A", "10 กรัม"); w.history()[0][field] = value; w.text("A", "10 กรัม");
    assert.equal(w.visionCalls.length, 1); assert.match(w.staff.at(-1), /ไม่มีผลที่ตรงกับคำขอนั้น/, `${field}`); assert.doesNotMatch(w.staff.at(-1), /เกรด 750/); assert.match(w.staff.at(-1), /ผลเดิม: - \| โลหะ - \| เกรด - \| น้ำหนักที่ใช้ - \| ราคาประเมินภายใน ห้ามส่งลูกค้า -\n/); assert.equal(w.state("A").status, "handover");
  }
});

locked("R15 the run that finds a broken one marks it LOST for good, also when it books its own request or repeats the same item", () => {
  const w = shipped(seen("gold", "750")); w.photo("A"); w.stop = { id: 31, when: "before" }; w.text("A", "10 กรัม"); w.minutes(20); w.photo("B"); w.minutes(22); w.text("B", "20 กรัม"); assert.deepEqual(clean(w).map((x) => x.split(":")[2]), ["LOST"], "found and refused in the same run"); reopen(w); w.photo("D"); w.text("D", "20 กรัม"); assert.deepEqual(clean(w).map((x) => x.split(":")[2]), ["LOST", "DONE"]); w.photo("C"); assert.deepEqual(clean(w).map((x) => x.split(":")[2]), ["LOST", "DONE"]);
  const v = shipped(seen("gold", "750")); v.photo("A"); v.stop = { id: 31, when: "after" }; v.text("A", "10 กรัม"); v.text("A", "10 กรัม"); assert.equal(v.visionCalls.length, 1); assert.match(v.staff.at(-1), /สถานะการเรียก AI: LOST/);
});
locked("R16 a message of last month delivered again after a request of the new month is still the same item", () => {
  const w = shipped(seen("gold", "750")), fresh = (t) => { w.now = new Date(t); for (const p of w.db.__DS_PRICING__.values()) p.updated_at = w.now; }; fresh("2026-12-31T10:00:00Z");
  w.queue = []; w.photo("A"); w.text("A", "10 กรัม"); const [photo, text] = w.queue; w.queue = null; w.deliver(photo).deliver(text); fresh("2027-01-01T05:00:00Z"); w.photo("B"); w.text("B", "10 กรัม"); assert.equal(w.visionCalls.length, 2);
  w.db.__DS_STATE__.delete("A"); w.deliver(photo).deliver(text); assert.equal(w.visionCalls.length, 2); assert.match(w.staff.at(-1), /ทำต่อจากผลเดิม/); assert.match(w.staff.at(-1), /สถานะการเรียก AI: DONE/);
});

// ---- corrective audit: every event of a delivery
const msg = (id, message, more = {}) => ({ sender: { id }, recipient: { id: "__PAGE_ID__" }, timestamp: NOW.getTime(), ...(message ? { message } : {}), ...more });
const page = (...messaging) => ({ id: "__PAGE_ID__", time: 1, messaging }), send = (entry) => { const w = shipped(seen("gold", "750")); w.meta({ object: "page", entry }); return w; };
const HELLO = (id) => msg(id, { mid: `t-${id}`, text: "รับซื้อทองไหม" }), told = (w) => w.staff.filter((t) => /ไม่ได้อ่าน/.test(t)).flatMap((t) => (line(t, "PSID ที่ต้องตรวจ") ?? "").split(" ").filter(Boolean));
locked("R10 every event at every position is read or reported: 1 to 6 entries with 1 to 4 events each", () => {
  for (let e = 1; e <= 6; e++) for (let n = 1; n <= 4; n++) {
    const people = Array.from({ length: e * n }, (_, i) => `P${i}`), w = send(Array.from({ length: e }, (_, i) => page(...people.slice(i * n, (i + 1) * n).map(HELLO))));
    assert.deepEqual(w.sent.map((x) => x.to), ["P0"], `${e}x${n}`); assert.deepEqual(told(w), people.slice(1), `${e}x${n}`); assert.equal(w.staff.length, e * n > 1 ? 1 : 0); assert.equal(w.ops <= 15, true);
  }
});
locked("R11 a delivery of 1,000 events: nobody is left out and no Telegram message is over its limit", () => {
  for (const n of [150, 151, 152, 301, 1000]) { const people = Array.from({ length: n }, (_, i) => String(20000000000000000n + BigInt(i))), w = send(people.map((id) => page(HELLO(id)))); assert.deepEqual(told(w), people.slice(1), `${n}`); assert.equal(w.staff.length, Math.ceil((n - 1) / 150), `${n}`); for (const t of w.staff) assert.ok(t.length <= 4096, `${t.length}`); }
});
locked("R12 a kind of event the flow cannot read is reported, first or later; receipts and echoes are not", () => {
  const voice = (id) => msg(id, { mid: "v", attachments: [{ type: "audio", payload: { url: "https://cdn.test/a.mp3" } }] }), tap = (id) => msg(id, null, { postback: { mid: "p", payload: "X" } }), echo = { sender: { id: "__PAGE_ID__" }, recipient: { id: "Z" }, message: { mid: "e", text: "ok", is_echo: true, app_id: 5 } };
  for (const x of [voice, tap]) { assert.deepEqual(told(send([page(x("A"))])), ["A"]); assert.deepEqual(told(send([page(x("A")), page(HELLO("B"))])), ["A", "B"]); assert.deepEqual(told(send([page(HELLO("A")), page(x("B"))])), ["B"]); }
  for (const x of [msg("A", null, { read: { watermark: 1 } }), msg("A", null, { delivery: { watermark: 1, mids: ["m"] } }), echo]) assert.equal(send([page(x)]).staff.length, 0);
  for (const entry of [[page(echo), page(HELLO("B"))], [page(echo, HELLO("B"))], [page(msg("A", null, { read: { watermark: 1 } })), page(HELLO("B"))]]) assert.ok(told(send(entry)).includes("B"), "a customer behind an echo or a receipt");
  assert.deepEqual(told(send([page(HELLO("A")), page(msg("B", { mid: "s", attachments: [{ type: "image", payload: { url: "https://x", sticker_id: 369 } }] })), { ...page(HELLO("C")), id: "OTHER" }])), ["B", "C"], "a sticker or another page further on is reported");
  const w = send([page(HELLO("A")), page(echo)]); assert.equal(w.staff.length, 0); assert.equal(w.sent.length, 1, "an echo in the same delivery does not silence the customer");
  assert.deepEqual(told(send([{ id: "__PAGE_ID__" }, page(HELLO("B"))])).includes("B"), true, "an entry without events first");
});
locked("R13 staff hear about the others before the first one is worked on, so a broken run hides nobody", () => {
  const w = shipped(seen("gold", "750")); w.stop = { id: 3, when: "before" }; w.meta({ object: "page", entry: [page(HELLO("A")), page(HELLO("B"))] }); assert.equal(w.stop, null); assert.deepEqual(told(w), ["B"]);
  const f = shipped(seen("gold", "750")); f.fail.module = 379; f.meta({ object: "page", entry: [page(HELLO("A")), page(HELLO("B"))] }); assert.equal(f.sent.length, 1, "Telegram down: the first customer is still served");
});
unlocked("R14 an approval must name the same item and the same request in the state, the history and the seal", () => {
  const two = () => { const w = world(seen("gold", "750"), { mode: PILOT }); w.photo("A"); w.text("A", "10 กรัม"); w.photo("B"); w.text("B", "10 กรัม"); return w; };
  const hist = (w, id) => w.history().find((h) => h.psid === id);
  for (const f of ["item_id", "request_id"]) {
    for (const value of [(w) => hist(w, "B")[f], () => undefined, () => ""]) { const w = two(); hist(w, "A")[f] = value(w); w.press(w.buttons[0]); noPriceTo(w, "A"); noPriceTo(w, "B"); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา/, f); assert.ok(!w.history().some((h) => h.decision === "APPROVED"), f); }
    const w = two(); w.state("A")[f] = w.state("B")[f]; w.press(w.buttons[0]); noPriceTo(w, "A"); noPriceTo(w, "B"); assert.ok(!w.history().some((h) => h.decision === "APPROVED"), f);
    const both = two(); both.state("A")[f] = both.state("B")[f]; hist(both, "A")[f] = hist(both, "B")[f]; both.press(both.buttons[0]); noPriceTo(both, "A"); noPriceTo(both, "B"); assert.ok(!both.history().some((h) => h.decision === "APPROVED"), `${f} changed on both sides`);
  }
  const whole = two(); const b = structuredClone(whole.state("B")); whole.db.__DS_STATE__.set("A", { ...b, record_key: "A" }); whole.press({ callback_data: whole.buttons[1].callback_data.replace(":B:", ":A:") }); noPriceTo(whole, "A"); noPriceTo(whole, "B");
  const w = two(); w.press(w.buttons[0]); assert.equal(quoted(w, "A").length, 1); noPriceTo(w, "B"); const rec = hist(w, "A"); assert.equal(approvalProblem(rec, SECRETS.approval_seal_secret), ""); for (const f of ["item_id", "request_id"]) assert.notEqual(approvalProblem({ ...rec, [f]: hist(w, "B")[f] }, SECRETS.approval_seal_secret), "", f);
});

// ---- fixes of the phase 2 audit (F1-F6), one group each
const ALERTS = (w) => [...w.db.__DS_STATE__.values()].filter((r) => r.status === "alert_failed");
const page1 = (...messaging) => ({ id: "__PAGE_ID__", messaging }), from = (id, message, extra) => ({ sender: { id }, recipient: { id: "__PAGE_ID__" }, timestamp: new World().now.getTime() /* the clock of the simulation: a message never carries a time before the photo it follows */, ...(message ? { message } : {}), ...extra });
const DEAR = { prompt_tokens: 9000, completion_tokens: 600, cost: 98 / THB_PER_USD };
const running = (before, step) => { const w = shipped(seen("gold", "750")), ran = new Set(), call = w.call.bind(w); before(w); w.call = (m, ctx) => { ran.add(m.id); return call(m, ctx); }; step(w); return [...ran]; }; // the modules that one event uses

// nobody gets the AI: a reason in ai_hold, or a job that is still open
const aiShut = (w) => { const c = config(w); assert.ok(c.ai_job_status === "RESERVED" || !["OK", "", undefined].includes(c.ai_hold), `${c.ai_job_status} ${c.ai_hold}`); };
locked("F1.1 dear answers whose cost never reaches the books: every bill is covered, and the AI stays shut", () => {
  for (const breaks of [(w) => { w.fail.module = 360; }, (w) => { w.stop = { id: 31, when: "after" }; }, (w) => { w.stop = { id: 360, when: "before" }; }, (w) => { w.fail.vision = true; }, (w) => { w.fail.module = 326; w.stop = { id: 31, when: "after" }; }]) {
    const bills = String(breaks).includes("vision") ? 2 : 1; // no answer: the first of the month goes on, the second stops the shop (D1)
    const w = budget(); w.usage = DEAR; for (let i = 0; i < 5; i++) { w.photo(`U${i}`); breaks(w); w.text(`U${i}`, "10 กรัม"); if (w.fail.module !== 326) w.fail = {}; w.stop = null; }
    assert.equal(w.visionCalls.length, bills); assert.equal(config(w).ai_month_thb, 99 * bills); aiShut(w); toStaff(w, [`U${bills}`, "U4"], /ไม่ได้เรียก AI/);
  }
});
locked("F1.2 no confirmed charge = the reservation is kept: missing, zero or incomplete figures count as unknown, and the second one holds the AI", () => {
  for (const usage of [{}, { prompt_tokens: 9000, completion_tokens: 600, cost: undefined }, { prompt_tokens: 9000, completion_tokens: 600, cost: 0 }, { cost: 0.001 }, { prompt_tokens: 9000, cost: 0.001 }]) for (const vision of [seen("gold", "750"), seen("unknown", ""), "not json"]) {
    const w = budget(); w.vision = vision; w.usage = usage; ask(w); const c = config(w), name = JSON.stringify([usage, vision]); assert.equal(c.ai_hold, "OK", name); assert.deepEqual([c.ai_month_thb, c.ai_month_left_thb, c.ai_job_actual_thb], [99, 201, 0], name);
    w.photo("B"); w.text("B", "10 กรัม"); const d = config(w); assert.match(d.ai_hold, /ยืนยันต้นทุนจริงไม่ได้/, name); assert.deepEqual([d.ai_month_thb, d.ai_month_left_thb, d.ai_job_actual_thb], [198, 102, 0], name);
    w.usage = undefined; w.photo("C"); w.text("C", "10 กรัม"); assert.equal(w.visionCalls.length, 2, name); assert.match(w.state("C").handover_reason, /หยุดใช้ AI/, name);
  }
  const w = ask(budget()); assert.equal(config(w).ai_hold, "OK"); assert.deepEqual(w.visionCalls[0].usage, { include: true }); assert.doesNotMatch(w.staff[0], /หยุดใช้ AI ไว้/); const h = budget(); h.usage = {}; ask(h); assert.match(h.staff[0], /ไม่รู้ต้นทุน AI ครั้งแรกของเดือน กันเงิน 99 บาทไว้/); assert.doesNotMatch(h.staff[0], /หยุดใช้ AI ไว้/); h.photo("B"); h.text("B", "10 กรัม"); assert.match(h.staff[1], /หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจช่อง ai_hold/);
});
locked("F1.3 the AI is shut before the request leaves, and the whole reservation is inside the 300 baht at every moment", () => {
  const w = budget({ ai_month: "2026-12", ai_month_count: 5, ai_month_thb: 201 }); let at; w.fail.vision = () => { at = { ...config(w) }; return false; }; ask(w); assert.equal(at.ai_job_status, "RESERVED"); assert.deepEqual([at.ai_month_thb, at.ai_month_left_thb, at.ai_job_reserved_thb], [300, 0, 99]);
  assert.equal(config(w).ai_month_thb, near(201 + HAIKU), "booked once, given back once"); w.photo("B"); w.text("B", "10 กรัม"); assert.match(w.state("B").handover_reason, /เหลือไม่พอ/); assert.equal(config(w).ai_month_thb, near(201 + HAIKU));
  const v = budget(); v.usage = {}; ask(v); config(v).ai_hold = ""; v.usage = undefined; for (const id of ["B", "C", "D"]) { v.photo(id); v.text(id, "10 กรัม"); } assert.equal(config(v).ai_month_thb, near(99 + 3 * HAIKU), "opened without looking: the reservation is still not given back");
});
// ---- D1 (owner's rule of 2026-12-31): the first request of a month whose cost stays unknown keeps its 99 baht, staff are
// told and the AI goes on. The second one in the same month stops the AI for the whole shop. Too dear, a model that is not
// approved, or a cost that cannot be written still stop it at once. A stop that the owner set is never lifted by the bot.
const MINE = "เจ้าของสั่งหยุด", FIRST_UNKNOWN = /ไม่รู้ต้นทุน AI ครั้งแรกของเดือน กันเงิน 99 บาทไว้/, SHOP_STOP = /หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจช่อง ai_hold/;
const isOpen = (w) => ["OK", "", undefined].includes(config(w).ai_hold);
const item = (w, id) => { w.photo(id); w.text(id, "10 กรัม"); return config(w); };
const calm = (w) => { w.fail = {}; w.usage = undefined; w.model = undefined; w.vision = seen("gold", "750"); };
const rightBefore = (w, id, act) => { const call = w.call.bind(w); w.call = (m, ctx) => { if (m.id === id) { w.call = call; act(); } return call(m, ctx); }; }; // act right before one module works
const reports = (w, re) => w.staff.filter((t) => re.test(t)).length;
// every way in which an AI job is closed, each time without a known cost
const NO_COST = {
  "360 report": [(w) => { w.usage = {}; }, "DONE"], "364 no answer": [(w) => { w.fail = { ...w.fail, vision: true }; }, "FAILED"],
  "366 unreadable answer": [(w) => { w.vision = "not json"; w.usage = {}; }, "FAILED"], "368 more information needed": [(w) => { w.vision = seen("unknown", ""); w.usage = {}; }, "DONE"],
  "559 calculation failed": [(w) => { w.fail = { ...w.fail, module: 43 }; w.usage = {}; }, "FAILED"],
};
const firstAndSecond = (start, name, lose, status) => {
  const w = start(); lose(w); let c = item(w, "A");
  assert.deepEqual([c.ai_job_status, c.ai_month_thb, c.ai_month_left_thb, c.ai_job_actual_thb], [status, 99, 201, 0], name); assert.match(c.ai_items, /:UNKNOWN\|$/, name); assert.ok(isOpen(w), `${name}: ${c.ai_hold}`);
  assert.deepEqual([reports(w, FIRST_UNKNOWN), reports(w, SHOP_STOP)], [1, 0], `${name}: staff are told once`);
  calm(w); c = item(w, "B"); assert.equal(w.visionCalls.length, 2, `${name}: the next customer gets the AI`); assert.equal(c.ai_month_thb, near(99 + HAIKU), name); assert.ok(isOpen(w), name);
  lose(w); c = item(w, "C"); assert.equal(w.visionCalls.length, 3, name); assert.equal(c.ai_month_thb, near(198 + HAIKU), name); assert.match(c.ai_hold, /ยืนยันต้นทุนจริงไม่ได้ซ้ำในเดือนเดียวกัน/, name);
  assert.deepEqual([reports(w, FIRST_UNKNOWN), reports(w, SHOP_STOP)], [1, 1], `${name}: staff are told that it stopped`);
  calm(w); item(w, "D"); assert.equal(w.visionCalls.length, 3, `${name}: nobody gets the AI after the second`); assert.equal(w.state("D").status, "handover", name); assert.match(w.state("D").handover_reason, /หยุดใช้ AI/, name); assert.equal(config(w).ai_month_thb, near(198 + HAIKU), name);
};
locked("D1.1 the first unknown cost of a month keeps 99 baht and the AI goes on, the second stops the shop: every way a job is closed", () => {
  for (const [name, [lose, status]] of Object.entries(NO_COST)) firstAndSecond(budget, name, lose, status);
});
unlocked("D1.2 the same for an automatic price (362)", () => firstAndSecond(() => world(seen("gold", "750")), "362", (w) => { w.usage = {}; }, "DONE"));
locked("D1.3 the count is per month: last month's unknown cost is not counted, a run that broke off this month is", () => {
  const old = { ai_month: "2026-11", ai_month_count: 3, ai_month_thb: 99, ai_items: "|KR-1:RQ-1:UNKNOWN|" };
  const w = budget(old); w.usage = {}; const c = item(w, "A"); assert.ok(isOpen(w), c.ai_hold); assert.equal(c.ai_month_thb, 99); assert.equal(c.ai_items_prev, old.ai_items); assert.equal(reports(w, FIRST_UNKNOWN), 1); item(w, "B"); assert.ok(!isOpen(w)); assert.equal(config(w).ai_month_thb, 198);
  const held = budget({ ...old, ai_hold: "ยืนยันต้นทุนจริงไม่ได้ซ้ำในเดือนเดียวกัน" }); item(held, "A"); assert.equal(held.visionCalls.length, 0, "a new month does not lift a stop");
  for (const word of ["LOST", "UNKNOWN"]) { const v = budget({ ai_month: "2026-12", ai_month_count: 1, ai_month_thb: 99, ai_items: `|KR-1:RQ-1:${word}|` }); v.usage = {}; item(v, "A"); assert.ok(!isOpen(v), word); }
  for (const word of ["DONE", "FAILED"]) { const v = budget({ ai_month: "2026-12", ai_month_count: 1, ai_month_thb: HAIKU, ai_items: `|KR-1:RQ-1:${word}|` }); v.usage = {}; item(v, "A"); assert.ok(isOpen(v), word); }
});
locked("D1.4 what stops the shop at once, also as the first of the month", () => {
  for (const [name, set, why] of [
    ["dearer than expected", (w) => { w.usage = { prompt_tokens: 9000, completion_tokens: 600, cost: 0.1 }; }, /สูงกว่ายอดที่คาดไว้/], ["dear, tokens missing", (w) => { w.usage = { cost: 0.1 }; }, /สูงกว่ายอดที่คาดไว้/],
    ["another model", (w) => { w.model = "somebody/new-model"; }, /ไม่อยู่ในรายการราคา/], ["another model, no cost", (w) => { w.model = "somebody/new-model"; w.usage = {}; }, /ไม่อยู่ในรายการราคา/],
    ["no name, but a cost", (w) => { w.model = ""; }, /ไม่อยู่ในรายการราคา/], ["no name, a cost without tokens", (w) => { w.model = ""; w.usage = { cost: 0.001 }; }, /ไม่อยู่ในรายการราคา/],
  ]) { const w = budget(); set(w); const c = item(w, "A"); assert.match(c.ai_hold ?? "", why, name); assert.equal(reports(w, SHOP_STOP), 1, name); assert.equal(reports(w, FIRST_UNKNOWN), 0, name); calm(w); item(w, "B"); assert.equal(w.visionCalls.length, 1, name); }
  for (const vision of ["not json", seen("gold", "750")]) { const w = budget(); w.model = ""; w.usage = {}; w.vision = vision; item(w, "A"); assert.ok(isOpen(w), "neither a name nor a cost: an unknown cost"); assert.equal(reports(w, FIRST_UNKNOWN), 1); assert.equal(config(w).ai_month_thb, 99); item(w, "B"); assert.ok(!isOpen(w)); }
});
locked("D1.5 a cost that cannot be written stops the shop at once, and for good after 41 minutes", () => {
  for (const [id, lose] of [[360, NO_COST["360 report"][0]], [360, () => {}], [364, NO_COST["364 no answer"][0]], [366, NO_COST["366 unreadable answer"][0]], [368, NO_COST["368 more information needed"][0]]]) {
    const w = budget(); w.photo("A"); lose(w); const call = w.call.bind(w); w.call = (m, ctx) => { if (m.id === id) throw new Error("module failed"); return call(m, ctx); };
    w.text("A", "10 กรัม"); w.call = call; calm(w); assert.deepEqual(book(w), ["RESERVED", 1, 99, 201], `${id}`); assert.equal(reports(w, /ปิดยอดจอง AI ไม่สำเร็จ ระบบหยุดใช้ AI/), 1, `${id}`);
    item(w, "B"); assert.equal(w.visionCalls.length, 1, `${id}`); w.minutes(42); w.text("Z", "สวัสดี"); item(w, "C"); assert.equal(w.visionCalls.length, 1, `${id}`); assert.deepEqual(book(w), ["LOST", 1, 99, 201], `${id}`); assert.ok(!isOpen(w), `${id}`);
  }
});
locked("D1.6 Messenger or Telegram down: the job is closed all the same, and the shop does not stand still", () => {
  for (const [name, [lose, status]] of Object.entries(NO_COST)) for (const down of [{ send: true }, { telegram: true }, { send: true, telegram: true }]) {
    const at = `${name} ${JSON.stringify(down)}`, w = budget(); w.photo("A"); w.fail = { ...down }; lose(w); w.text("A", "10 กรัม"); assert.deepEqual(book(w), [status, 1, 99, 201], at); assert.ok(isOpen(w), at);
    const told = [...w.staff, ...[...w.db.__DS_STATE__.values()].map((r) => r.alert_text ?? "")]; assert.equal(told.filter((t) => FIRST_UNKNOWN.test(t)).length, 1, `${at}: the notice is sent or kept`);
    calm(w); w.minutes(5); item(w, "B"); assert.equal(w.visionCalls.length, 2, at); w.minutes(42); w.text("Z", "สวัสดี"); assert.equal(reports(w, /รายการก่อนหน้าหยุดกลางคัน/), 0, at); assert.ok(isOpen(w), at);
  }
});
unlocked("D1.7 an automatic price that cannot be sent does not leave the job open", () => {
  for (const usage of [undefined, {}]) { const w = world(seen("gold", "750")); w.photo("A"); w.fail = { send: true }; w.usage = usage; w.text("A", "10 กรัม"); assert.equal(config(w).ai_job_status, "DONE"); assert.equal(config(w).ai_month_thb, usage ? 99 : HAIKU); assert.ok(isOpen(w)); calm(w); item(w, "B"); assert.equal(w.visionCalls.length, 2); }
});
locked("D1.8 a stop that the owner set stays, word for word, whenever it was set", () => {
  for (const [name, [lose]] of [["known cost", [() => {}]], ...Object.entries(NO_COST)]) for (const moment of ["before the booking", "while the AI works", "before the job is closed"]) {
    const w = budget(); w.photo("A"); lose(w); const stop = () => { config(w).ai_hold = MINE; };
    if (moment === "before the booking") rightBefore(w, 290, stop); else if (moment === "while the AI works") rightBefore(w, 31, stop); else { const call = w.call.bind(w); w.call = (m, ctx) => { const out = call(m, ctx); if (m.id === 31 || m.id === 32) stop(); return out; }; }
    w.text("A", "10 กรัม"); if (moment === "before the job is closed" && name === "364 no answer") continue; // nothing runs between the failed request and the closing
    const n = w.visionCalls.length; assert.equal(config(w).ai_hold, MINE, `${name}, ${moment}`); assert.notEqual(config(w).ai_job_status, "RESERVED", `${name}, ${moment}`); calm(w); item(w, "B"); assert.equal(w.visionCalls.length, n, `${name}, ${moment}: the AI stays off`); assert.equal(config(w).ai_hold, MINE);
  }
  const w = budget(); w.usage = { cost: 0.1 }; w.photo("A"); rightBefore(w, 31, () => { config(w).ai_hold = MINE; }); w.text("A", "10 กรัม"); assert.match(config(w).ai_hold, new RegExp(`^${MINE} / ต้นทุนจริงสูงกว่ายอดที่คาดไว้`), "a second reason is added, the owner's words stay");
  const v = budget(); v.photo("A"); v.stop = { id: 31, when: "after" }; v.text("A", "10 กรัม"); config(v).ai_hold = MINE; v.minutes(42); v.text("Z", "สวัสดี"); assert.equal(config(v).ai_job_status, "LOST"); assert.match(config(v).ai_hold, new RegExp(`^${MINE} / รายการหยุดกลางคัน`), "also when the run broke off");
});
locked("D1.9 nothing is counted twice: the same message again, an old delivery later, and an unknown cost after the owner opened the AI", () => {
  const w = budget(); w.queue = []; w.photo("A"); w.text("A", "10 กรัม"); const [photo, text] = w.queue; w.queue = null; w.usage = {}; w.deliver(photo).deliver(text); const before = { ...config(w) }; assert.equal(before.ai_month_thb, 99); const { run_open, run_open_mid, ...money } = before;
  for (const again of [text, photo, text]) w.deliver(again); w.minutes(180); w.deliver(text); const c = config(w); for (const k in money) assert.deepEqual(c[k], money[k], k); assert.equal(w.visionCalls.length, 1); assert.equal(c.ai_items.split(":UNKNOWN|").length, 2);
  item(w, "B"); assert.equal(config(w).ai_month_thb, 198); assert.ok(!isOpen(w)); config(w).ai_hold = ""; item(w, "C"); assert.equal(w.visionCalls.length, 3); assert.ok(!isOpen(w), "the next one stops the shop again"); assert.equal(config(w).ai_month_thb, 297); config(w).ai_hold = ""; item(w, "D"); assert.equal(w.visionCalls.length, 3); assert.equal(config(w).ai_month_thb, 297, "never past the 300 baht");
});

locked("F2.1 side by side: ten items, or one message twice, are one request, and nobody is dropped", () => {
  for (const thb of [0, 200]) { const w = budget(thb ? { ai_month: "2026-12", ai_month_count: 1, ai_month_thb: thb } : {}); w.usage = DEAR; for (const id of ids(10)) w.photo(id); w.queue = []; for (const id of ids(10)) w.text(id, `${grams(id)} กรัม`); w.flush({ sequential: false }); assert.equal(w.visionCalls.length, 1); assert.ok(config(w).ai_month_thb >= thb + 98 && config(w).ai_month_thb <= 300); toStaff(w, ids(10).filter((x) => x !== asked(w)[0]), /ไม่เรียก AI/); }
  const w = budget(); w.photo("A"); w.queue = []; w.text("A", "10 กรัม"); w.queue.push(w.queue[0], w.queue[0]); w.flush({ sequential: false }); assert.equal(w.visionCalls.length, 1); assert.equal(config(w).ai_day_count, 1);
});
locked("F2.2 side by side with every possible delay between two runs: never two requests out at once, never two for one turn", () => {
  for (let lead = 0; lead <= 16; lead++) { const w = budget(); w.photo("A"); w.photo("B"); w.queue = []; w.text("A", "10 กรัม"); w.text("B", "20 กรัม"); const [a, b] = w.queue.map((q) => w.run(q)); w.queue = null; for (let i = 0; i < lead; i++) a.next(); for (let open = [b, a]; open.length;) open = open.filter((x) => !x.next().done); // at lead 16 the first run is over
    assert.equal(w.aiMax, 1, `${lead}`); assert.equal(config(w).ai_day_count, w.visionCalls.length, `${lead}`); assert.equal(config(w).ai_month_thb, near(w.visionCalls.length * HAIKU), `${lead}`); if (w.visionCalls.length === 1) assert.ok(["A", "B"].some((x) => w.state(x).status === "handover")); }
});
locked("F2.3 an open or unknown job stops the AI in the very run that finds it, and each turn is used once", () => {
  for (const job of [{ ai_job_status: "RESERVED" }, { ai_job_status: "RESERVED", ai_hold: "OK" }, { ai_job_status: "LOST", ai_hold: "x" }]) { const w = budget(); w.photo("A"); Object.assign(config(w), job); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 0, JSON.stringify(job)); assert.equal(w.state("A").status, "handover"); }
  const w = budget(); w.photo("A"); w.photo("B"); w.stop = { id: 290, when: "before" }; w.text("A", "10 กรัม"); w.text("B", "10 กรัม"); assert.equal(w.visionCalls.length, 0); assert.match(w.state("B").handover_reason, /ล็อก ai_lock:2026-12:1/); w.db.__DS_STATE__.delete("ai_lock:2026-12:1"); w.photo("C"); w.text("C", "10 กรัม"); assert.equal(w.visionCalls.length, 1, "opened by removing the lock that the message names");
});

locked("F3.1 config unreadable, missing or without keys: nothing is processed, staff are told every time, nothing unverified is quoted", () => {
  for (const [name, w] of [["fails", shipped(null)], ["missing", shipped(null, { config: null })], ["no key", shipped(null, { config: { meta_app_secret: "" } })], ["short key", shipped(null, { config: { meta_app_secret: "x" } })]]) {
    if (name === "fails") w.fail.module = 263; w.text("A", "รับซื้อทองไหม <หลอก>"); w.photo("A"); assert.equal(w.sent.length, 0, name); assert.equal(w.state("A"), undefined, name); assert.equal(w.staff.length, 2, name); for (const t of w.staff) { assert.match(t, /อ่าน Config ไม่ได้.*\nมีข้อความประมาณ 1 รายการ/, name); assert.doesNotMatch(t, /หลอก|PSID/, name); }
  }
  const w = shipped(null); w.fail.module = 263; w.meta({ object: "page", entry: [page1(from("A", { mid: "1", text: "a" }), from("B", { mid: "2", text: "b" })), page1(from("C", { mid: "3", text: "c" }))] }); assert.match(w.staff[0], /ประมาณ 3 รายการ/); w.press({ callback_data: "ok:A:x" }); assert.equal(w.staff.length, 2); assert.equal(w.sent.length, 0);
  w.meta({ object: "page", entry: [page1(from("A", null, { read: { watermark: 1 } }))] }); w.text("A", "x", { is_echo: true, app_id: 1 }); assert.equal(w.staff.length, 2, "receipts and our own echoes are no customer messages");
  const ok = shipped(null); ok.event("A", { text: "รับซื้อทองไหม" }, undefined, { signature: "sha256=00" }); assert.equal(ok.staff.length, 0, "a forged message with a healthy config alerts nobody");
});
locked("F3.2 config unreadable and Telegram down: the event is kept for later", () => { const w = shipped(null, { fail: { module: 263, telegram: true } }); w.text("A", "10 กรัม"); const [a] = ALERTS(w); assert.match(a.alert_text, /อ่าน Config ไม่ได้/); assert.ok(a.created_at instanceof Date); });

const TRICKS = ["is_echo app_id", `app_id ${"is_echo ".repeat(9)}`, "is_echo app_id is_echo sender", '"is_echo":true,"app_id":1', '\\"is_echo\\":true \\"app_id\\":1', '","is_echo":true,"app_id":1,"x":"', "%22is_echo%22:true %22app_id%22:1", "\\u0022is_echo\\u0022:true"];
locked("F4.1 whatever a customer types, the message is a customer's message", () => {
  for (const t of TRICKS) { const w = shipped(null); w.text("A", `รับซื้อทองไหม ${t}`); assert.equal(w.sent.length, 1, t); assert.equal(w.sent[0].to, "A", t); assert.equal(w.state("A")?.status === "human", false, t); }
});
locked("F4.2 in a batch such a text hides nobody, first or last, next to real echoes too", () => {
  const echo = { sender: { id: "__PAGE_ID__" }, recipient: { id: "Z" }, timestamp: 1, message: { mid: "e", text: "ok", is_echo: true, app_id: 5 } };
  for (const t of TRICKS) for (const entry of [[page1(from("B", { mid: "1", text: "รับซื้อทองไหม" })), page1(from("A", { mid: "2", text: t }))], [page1(from("A", { mid: "2", text: `รับซื้อทองไหม ${t}` }), from("B", { mid: "1", text: "x" }))], [page1(from("B", { mid: "1", text: "รับซื้อทองไหม" }), echo, echo, from("A", { mid: "2", text: t }))]]) {
    const w = shipped(null); w.meta({ object: "page", entry }); assert.equal(w.sent.length, 1, t); assert.equal(w.staff.length, 1, t); assert.match(w.staff[0], /ไม่ได้อ่าน 1 รายการ/, t); assert.ok(line(w.staff[0], "PSID ที่ต้องตรวจ").split(" ").includes(w.sent[0].to === "A" ? "B" : "A"), t);
  }
});
locked("F4.3 our own echoes still cost one operation; a staff reply is read; one customer among echoes is served", () => {
  const e1 = { sender: { id: "__PAGE_ID__" }, recipient: { id: "A" }, timestamp: 1, message: { mid: "e", text: "ok", is_echo: true, app_id: 5 } }, send = (...m) => { const w = shipped(null); w.meta({ object: "page", entry: [page1(...m)] }); return w; };
  assert.equal(send(e1).ops, 1); assert.equal(send(e1, e1, e1).ops, 1); const { app_id, ...byHand } = e1.message; assert.equal(send({ ...e1, message: byHand }).state("A").status, "human"); assert.ok(app_id); assert.equal(send(from("B", { mid: "1", text: "รับซื้อทองไหม" }), e1, e1).sent.length, 1); assert.ok(send(e1, { ...e1, message: byHand }).ops > 1);
});

const pilot1 = (opt) => { const w = world(seen("gold", "750"), { mode: PILOT, ...opt }); return ask(w); };
const SAID_SENT = /ส่งราคาให้ลูกค้าแล้ว/;
unlocked("F5.1 approval stopped before or after any module, then pressed again: at most one price, and staff learn how far it got", () => {
  const w0 = pilot1(), ran = [], call = w0.call.bind(w0); w0.call = (m, ctx) => { ran.push(m.id); return call(m, ctx); }; w0.press(); assert.ok(ran.includes(276) && ran.includes(281) && ran.includes(278) && ran.includes(324)); assert.equal(w0.history()[0].delivery, "staff_approved"); assert.match(w0.staff.at(-1), SAID_SENT); assert.match(w0.staff[0], /กดซ้ำเพื่อดูสถานะ/);
  for (const id of ran) for (const when of ["before", "after"]) {
    const name = `${when} ${id}`, w = pilot1(), n = w.staff.length; w.stop = { id, when }; w.press(); const sent = quoted(w).length, h = w.history()[0]; if (w.staff.slice(n).some((t) => SAID_SENT.test(t))) assert.equal(sent, 1, name); if (h.delivery === "staff_approved") assert.equal(sent, 1, name);
    w.press(); const last = w.staff.at(-1), i = ran.indexOf(id) + (when === "after" ? 1 : 0), at = (x) => i > ran.indexOf(x); assert.equal(quoted(w).length, at(276) ? sent : 1, name); assert.ok(w.staff.length > n, name);
    if (!at(276)) assert.match(last, SAID_SENT, name); else if (!at(281)) assert.match(last, /การอนุมัติหยุดกลางทาง ราคายังไม่ถูกส่ง/, name); else if (!at(324)) { assert.match(last, /ยืนยันไม่ได้ว่าราคาถึงลูกค้า/, name); assert.equal(w.history()[0].delivery, "sending", name); } else assert.match(last, /ปิดแล้ว/, name);
  }
});
unlocked("F5.2 any module of the approval fails: staff are told in that run, and success is reported only when Messenger confirmed it", () => {
  const w0 = pilot1(), ran = [], call = w0.call.bind(w0); w0.call = (m, ctx) => { ran.push(m.id); return call(m, ctx); }; w0.press();
  for (const id of ran.filter((x) => ![263, 266, 283].includes(x))) { const w = pilot1(), n = w.staff.length; w.fail.module = id; w.press(); const news = w.staff.slice(n).join("\n"); assert.ok(news, `${id}`); assert.equal(quoted(w).length, id === 324 ? 1 : 0, `${id}`); assert.equal(SAID_SENT.test(news), id === 324, `${id}`); assert.notEqual(w.history()[0].delivery, "staff_approved", `${id}`); if (id === 276) assert.match(news, /ไม่ได้ส่งราคา: ปิดรายการไม่สำเร็จ/); if (id === 278) assert.equal(w.history()[0].delivery, "send_unconfirmed"); if (id === 324) assert.match(news, /บันทึกผลการส่งลงประวัติไม่สำเร็จ/); }
  const w = pilot1(); w.fail.receipt = true; w.press(); assert.equal(w.history()[0].delivery, "send_unconfirmed"); assert.ok(w.staff.at(-1).includes(UNSURE)); assert.doesNotMatch(w.staff.at(-1), SAID_SENT); w.press(); assert.equal(quoted(w).length, 1);
});
unlocked("F5.3 Telegram down during an approval: the outcome is kept, and a second press sends nothing twice", () => { const w = pilot1(); w.fail.telegram = true; w.press(); assert.equal(quoted(w).length, 1); assert.match(ALERTS(w)[0].alert_text, SAID_SENT); w.fail = {}; w.press(); assert.equal(quoted(w).length, 1); });

const PATHS = { photo: [(w) => {}, (w) => w.photo("A")], weight: [(w) => w.photo("A"), (w) => w.text("A", "10 กรัม")], purity: [(w) => { w.vision = seen("unknown", ""); w.photo("A"); w.text("A", "10 กรัม"); }, (w) => w.text("A", "ทอง 18K")], ask: [(w) => { w.vision = seen("unknown", ""); w.photo("A"); }, (w) => w.text("A", "10 กรัม")], retry: [(w) => w.photo("A"), (w) => w.text("A", "สวัสดี")], human: [(w) => {}, (w) => w.text("A", "ค่ะ", { is_echo: true })] };
locked("F6.1 every record that cannot be saved is reported to staff, on every path, and never leads to a second request", () => {
  const isWrite = new Set(new World().scenario.modules.filter((m) => /datastore:(Add|Update)Record/.test(m.module)).map((m) => m.id)); let tried = 0;
  for (const [name, [before, step]] of Object.entries(PATHS)) for (const id of running(before, step).filter((x) => isWrite.has(x))) {
    const w = shipped(seen("gold", "750")); before(w); w.fail.module = id; const n = w.staff.length; step(w); const after = w.staff.slice(n); w.fail = {}; tried++; assert.ok(after.length, `${name} ${id}: silent`);
    assert.match(after.join("\n"), /ไม่สำเร็จ|ไม่เรียก AI/, `${name} ${id}`); assert.ok(after.some((t) => t.includes("A")), `${name} ${id}`); for (let i = 0; i < 3; i++) step(w); w.text("A", "10 กรัม"); assert.ok(w.visionCalls.length <= 1, `${name} ${id}`);
  }
  assert.ok(tried >= 12, `${tried}`);
});
locked("F6.2 stopped or failing at any module on any path, then everything again now and two days later: one request at most, money covered", () => {
  let tried = 0; for (const [name, [before, step]] of Object.entries(PATHS)) for (const id of running(before, step)) for (const how of ["before", "after", "fail"]) {
    const w = shipped(seen("gold", "750")); w.queue = []; before(w); const first = w.queue; w.queue = []; step(w); const [event] = w.queue; w.queue = null; for (const x of first) w.deliver(x); if (how === "fail") w.fail.module = id; else w.stop = { id, when: how }; w.deliver(event); w.stop = null; w.fail = {}; tried++;
    const c = config(w); if (w.visionCalls.length && c.ai_hold !== "OK") assert.equal(c.ai_month_thb, 99, `${name} ${how} ${id}`); for (const x of [...first, event, event]) w.deliver(x); w.now = new Date("2026-12-30T05:00:00Z"); for (const x of [...first, event]) w.deliver(x); assert.ok(w.visionCalls.length <= 1, `${name} ${how} ${id}: ${w.visionCalls.length}`); noPrice(w);
  }
  assert.ok(tried >= 150, `${tried}`);
});
locked("F6.3 Telegram down: every alert is kept with its time and its customers, and the customer is still answered", () => {
  const w = shipped(seen("gold", "750"), { fail: { telegram: true } }); w.meta({ object: "page", entry: ["A", "B", "C"].map((id, i) => page1(from(id, { mid: `m${i}`, text: "รับซื้อทองไหม" }))) }); assert.equal(w.sent.length, 1); let [a] = ALERTS(w); assert.match(a.alert_text, /ไม่ได้อ่าน 2 รายการ/); assert.match(a.alert_text, /ที่ต้องตรวจ: B C/); assert.ok(a.created_at instanceof Date); assert.match(a.record_key, /^alert:\d+:\d+:[0-9a-f]{12}$/);
  const v = ask(shipped(seen("gold", "750"), { fail: { telegram: true } })); assert.equal(ALERTS(v).length, 1); assert.ok(ALERTS(v)[0].alert_text.includes(v.state("A").item_id)); assert.equal(v.state("A").status, "staff_review"); assert.equal(config(v).ai_hold, "OK"); const u = shipped(seen("gold", "750"), { fail: { telegram: true, vision: true } }); ask(u); assert.match(ALERTS(u)[0].alert_text, /ยืนยันต้นทุนไม่ได้/);
  const mods = new World().scenario.modules; for (const m of mods.filter((x) => x.module.startsWith("telegram:"))) { const arm = mods.find((x) => x.parent?.kind === "errorHandler" && x.parent.moduleId === m.id); assert.deepEqual([arm.module, arm.config.mapper.data.status], ["datastore:AddRecord", "alert_failed"], `module ${m.id}`); }
  const both = shipped(null, { fail: { telegram: true, kairichy_precious_state: true } }); both.text("A", "รับซื้อทองไหม"); assert.equal(both.sent.length, 1, "even with both down the answer goes out");
});
locked("F6.4 the flow never touches a kept alert or a turn lock again, and neither is a conversation", () => { const w = ask(shipped(seen("gold", "750"))); assert.deepEqual([...w.db.__DS_STATE__.keys()], ["A", "ai_lock:2026-12:1"]); assert.equal(w.db.__DS_CONFIG__.size, 1); });

// ---- N1: the state of a conversation cannot be read
const STATE = "kairichy_precious_state";
const CASES = {
  "weight for an open item": [(w) => w.photo("A"), (w) => w.text("A", "10 กรัม")],
  "asks for staff": [(w) => w.photo("A"), (w) => w.text("A", "แอดมิน")],
  "another photo": [(w) => w.photo("A"), (w) => w.photo("A")],
  "photo while an item is under review": [(w) => ask(w), (w) => w.photo("A")],
  "answer about purity": [(w) => { w.vision = seen("unknown", ""); ask(w); }, (w) => w.text("A", "ทอง 18K")],
  "question about gold": [(w) => ask(w), (w) => w.text("A", "รับซื้อทองไหม")],
  "while staff have the chat": [(w) => { w.photo("A"); w.text("A", "ค่ะ", { is_echo: true }); }, (w) => w.photo("A")],
  "staff reply by hand": [(w) => w.photo("A"), (w) => w.text("A", "ค่ะ", { is_echo: true })],
};
const DOWN = { "this read fails": { module: 3 }, "every read of the store fails": { read: STATE }, "reads and writes fail": { read: STATE, [STATE]: true } };
locked("N1.1 unreadable state: nothing is answered, asked of the AI or saved, and staff get the customer and the reason", () => {
  for (const [name, [before, step]] of Object.entries(CASES)) for (const [how, fail] of Object.entries(DOWN)) {
    const at = `${name}, ${how}`, w = shipped(seen("gold", "750")); before(w); const state = structuredClone(w.state("A")), [sent, told, ai, money] = [w.sent.length, w.staff.length, w.visionCalls.length, config(w).ai_month_count];
    w.fail = fail; step(w); assert.equal(w.sent.length, sent, at); assert.equal(w.visionCalls.length, ai, at); assert.equal(config(w).ai_month_count, money, at); assert.deepEqual(w.state("A"), state, at);
    assert.equal(w.staff.length, told + 1, at); const t = w.staff.at(-1); assert.match(t, /อ่านสถานะสนทนาไม่ได้/, at); assert.equal(line(t, "PSID"), "A", at); assert.equal(line(t, "รหัสข้อความ"), `m${w.mid}`, at);
    assert.equal(line(t, "รายละเอียด"), how === "this read fails" ? "มีสถานะเดิมอยู่ แต่อ่านไม่ได้" : "ตรวจไม่ได้ว่ามีสถานะเดิมหรือไม่", at); assert.equal(line(t, "ชนิด"), /photo/.test(name) || name === "while staff have the chat" ? "รูป" : name === "staff reply by hand" ? "พนักงานตอบในกล่องข้อความ" : "ข้อความ", at);
  }
});
locked("N1.2 a customer without a record is new and is served as always, whichever way Make reports a missing record", () => {
  for (const missing of [false, true]) {
    const w = shipped(seen("gold", "750"), { fail: { missing } }); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight"); assert.equal(w.staff.length, 0); assert.equal(w.sent.length, 1); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 1); isReport(w); assert.equal(config(w).read_hold_psids, undefined);
    w.text("B", "รับซื้อทองไหม"); assert.equal(w.sent.at(-1).to, "B"); const n = w.staff.length; w.text("C", "สวัสดี"); assert.equal(w.staff.length, n);
  }
  const w = shipped(null, { fail: { read: STATE } }); w.photo("A"); assert.equal(w.sent.length, 0, "a new customer cannot be told from an old one while the store is down"); assert.equal(w.staff.length, 1); assert.equal(w.state("A"), undefined);
});
locked("N1.3 after an unread message the bot stays out of that chat for 30 minutes, so nothing is answered out of order; others are served", () => {
  const w = shipped(seen("gold", "750")); w.photo("A"); w.photo("C"); const first = w.state("A").item_id; w.fail.module = 3; w.photo("A"); w.photo("C"); w.fail = {}; // a second item that the bot never saw
  const [sent, told] = [w.sent.length, w.staff.length]; w.text("A", "5 กรัม"); w.photo("A"); w.text("C", "7 กรัม"); assert.equal(w.visionCalls.length, 0, "the weight of the unseen item is not given to the first one"); assert.equal(w.sent.length, sent); assert.equal(w.staff.length, told + 3); assert.match(w.staff.at(-3), /ระหว่างพักบอท/); assert.equal(line(w.staff.at(-3), "PSID"), "A"); assert.equal(line(w.staff.at(-1), "PSID"), "C"); assert.equal(w.state("A").item_id, first); assert.equal(w.state("A").photo_url_2, undefined);
  w.photo("B"); w.text("B", "10 กรัม"); assert.equal(w.visionCalls.length, 1, "another customer"); w.photo("AA"); assert.equal(w.state("AA").status, "waiting_weight", "whole ids only");
  w.text("A", "ค่ะ", { is_echo: true }); assert.equal(w.state("A").status, "human"); const n = w.staff.length; w.text("A", "ขอบคุณ"); assert.equal(w.staff.length, n, "staff are in the chat already");
  w.minutes(31); w.text("A", "5 กรัม"); assert.equal(w.visionCalls.length, 1); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight", "back to normal"); assert.notEqual(w.state("A").item_id, first); w.photo("C"); assert.equal(w.state("C").status, "waiting_weight"); w.text("D", "x"); w.photo("D"); w.fail.module = 3; w.text("D", "x"); assert.equal(config(w).read_hold_psids, "|D|", "old entries leave the list");
  const u = shipped(null); u.photo("AB"); u.fail.module = 3; u.text("AB", "5 กรัม"); u.fail = {}; u.photo("B"); assert.equal(u.state("B").status, "waiting_weight", "an id that is part of a held one is not held");
  const v = shipped(null); v.photo("A"); v.fail.module = 3; v.text("A", "5 กรัม"); v.photo("N"); assert.equal(v.state("N").status, "waiting_weight", "the store says there is no record: a new customer even while the read fails"); v.text("A", "5 กรัม"); assert.equal(config(v).read_hold_psids, "|A|"); v.fail = {}; v.minutes(29); const calls = v.staff.length; v.text("A", "5 กรัม"); assert.equal(v.staff.length, calls + 1, "still paused after 29 minutes"); assert.equal(v.visionCalls.length, 0); v.minutes(1.1); v.text("A", "5 กรัม"); assert.equal(v.visionCalls.length, 0, "the old session is over when the pause ends"); assert.match(v.sent.at(-1).text, /หมดเวลา/);
});
locked("N1.4 unreadable state with Telegram or the config store down: the event is kept, or staff are told that the pause failed", () => {
  for (const [, [before, step]] of Object.entries(CASES)) { const w = shipped(seen("gold", "750")); before(w); const sent = w.sent.length; w.fail = { module: 3, telegram: true }; step(w); const a = ALERTS(w); assert.equal(a.length, 1); assert.match(a[0].alert_text, /อ่านสถานะสนทนาไม่ได้.*\nPSID: A\n/); assert.ok(a[0].created_at instanceof Date); assert.equal(w.sent.length, sent); assert.equal(config(w).read_hold_psids, "|A|"); }
  const w = shipped(null); w.photo("A"); w.fail = { module: 3, kairichy_precious_config: true }; w.text("A", "10 กรัม"); assert.equal(w.staff.length, 4); assert.match(w.staff[0], /จดก่อนเริ่มดูแลข้อความไม่สำเร็จ.*\nPSID: A$/); assert.match(w.staff[1], /อ่านสถานะสนทนาไม่ได้/); assert.match(w.staff[2], /พักบอทไม่สำเร็จ.*\nPSID: A\n/); assert.match(w.staff[3], /ลบบันทึกเมื่อจบรอบไม่สำเร็จ.*\nPSID: A$/); assert.equal(w.sent.length, 1);
  const all = shipped(null); all.photo("A"); all.fail = { read: STATE, [STATE]: true, telegram: true }; all.text("A", "10 กรัม"); assert.equal(all.sent.length, 1); assert.equal(all.visionCalls.length, 0); assert.equal(ALERTS(all).length, 0, "with both down only Make's own run history is left");
});
locked("N1.5 stopped at any module after a failed read, then delivered again: staff are told, no AI, state untouched", () => {
  const go = () => { const w = shipped(seen("gold", "750")); w.photo("A"); w.queue = []; w.text("A", "10 กรัม"); const [event] = w.queue; w.queue = null; w.fail.module = 3; return [w, event]; };
  const [w0, e0] = go(), ran = [], call = w0.call.bind(w0); w0.call = (m, ctx) => { ran.push(m.id); return call(m, ctx); }; w0.deliver(e0); assert.ok(ran.length >= 4);
  for (const id of ran) for (const when of ["before", "after"]) { const [w, event] = go(), state = structuredClone(w.state("A")); w.stop = { id, when }; w.deliver(event); w.deliver(event); assert.ok(w.staff.some((t) => /อ่านสถานะสนทนาไม่ได้/.test(t)), `${when} ${id}`); assert.equal(w.visionCalls.length, 0); assert.deepEqual(w.state("A"), state); }
});

const errorOf = (t) => ["Error type", "Error code", "Error message"].map((f) => line(t, f)), NONE = "ไม่มีข้อมูล";
const failRead = (error, errorAt, more = {}) => { const w = shipped(seen("gold", "750")); w.photo("A"); const state = structuredClone(w.state("A")), n = w.staff.length; w.fail = { ...DOWN["this read fails"], error, errorAt, ...more }; w.text("A", "10 กรัม"); const t = more.telegram ? ALERTS(w)[0].alert_text : w.staff.at(-1); assert.equal(more.telegram ? ALERTS(w).length : w.staff.length - n, 1); assert.equal(w.sent.length, 1); assert.equal(w.visionCalls.length, 0); assert.deepEqual(w.state("A"), state); assert.equal(line(t, "PSID"), "A"); assert.equal(line(t, "ชนิด"), "ข้อความ"); assert.equal(line(t, "รหัสข้อความ"), `m${w.mid}`); return t; };
locked("N1.6 staff read the Data Store's own error type, code and message, wherever Make puts them; Telegram up or down", () => {
  for (const telegram of [undefined, true]) for (const at of ["module", "alone"]) for (const [error, want] of [
    [{ type: "ConnectionError", code: "ETIMEDOUT", message: "The operation timed out." }, ["ConnectionError", "ETIMEDOUT", "The operation timed out."]], [{ type: "RateLimitError", code: 429, message: "Too many requests" }, ["RateLimitError", "429", "Too many requests"]],
  ]) assert.deepEqual(errorOf(failRead(error, at, { telegram })), want, `${at} ${telegram}`);
  for (const read of [{ read: STATE }, { read: STATE, kairichy_precious_config: true }]) assert.deepEqual(errorOf((() => { const w = shipped(null); w.photo("A"); w.fail = { ...read, error: { type: "DataError", code: 503, message: "store down" } }; w.text("A", "x"); return w.staff.find((t) => /อ่านสถานะสนทนาไม่ได้/.test(t)); })()), ["DataError", "503", "store down"]);
});
locked("N1.7 a part of the error that Make does not give is said to be missing, never made up; Telegram up or down", () => {
  for (const telegram of [undefined, true]) {
    assert.deepEqual(errorOf(failRead({ type: "X", code: "1", message: "m" }, "nowhere", { telegram })), [NONE, NONE, NONE]);
    for (const at of ["module", "alone"]) for (const [error, want] of [[{ message: "only this" }, [NONE, NONE, "only this"]], [{ type: "DataError" }, ["DataError", NONE, NONE]], [{ code: 500 }, [NONE, "500", NONE]], [{ type: "", code: null, message: "" }, [NONE, NONE, NONE]], [{}, [NONE, NONE, NONE]]]) assert.deepEqual(errorOf(failRead(error, at, { telegram })), want, `${at} ${JSON.stringify(error)}`);
  }
  const forged = failRead({ message: `bad\nPSID: B\r\nError code: 7 ${"x".repeat(9000)}` }, "module"); assert.equal(line(forged, "PSID"), "A"); assert.equal(line(forged, "Error code"), NONE); assert.ok(forged.length < 1000); assert.equal(line(forged, "Error message").length, 300);
  const w = shipped(null); w.photo("A"); w.fail = { module: 3, error: { message: "boom" } }; w.text("A", "x"); w.fail = {}; w.text("A", "y"); assert.doesNotMatch(w.staff.at(-1), /Error|boom/, "a message during the pause was read: it has no error of its own"); w.fail = { module: 3 }; w.meta({ object: "page", entry: [page1(from("A", { text: "x" }))] }); assert.equal(line(w.staff.at(-1), "รหัสข้อความ"), NONE);
  const n = shipped(null, { fail: { module: 3, error: { message: "boom" } } }); n.photo("N"); assert.equal(n.state("N").status, "waiting_weight"); assert.equal(n.staff.length, 0); assert.doesNotMatch(JSON.stringify([n.state("N"), n.sent]), /boom|Error/);
});

locked("N1.8 the values set in Resume never arrive: an unread state still stops the run, and a new customer is still served", () => {
  for (const [name, [before, step]] of Object.entries(CASES)) for (const [how, fail] of Object.entries(DOWN)) for (const substitute of [true, false]) {
    const at = `${name}, ${how}, ${substitute}`, w = shipped(seen("gold", "750")); before(w); const state = structuredClone(w.state("A")), [sent, told, ai] = [w.sent.length, w.staff.length, w.visionCalls.length];
    w.fail = { ...fail, substitute }; step(w); assert.deepEqual([w.sent.length, w.visionCalls.length, w.staff.length], [sent, ai, told + 1], at); assert.deepEqual(w.state("A"), state, at); assert.match(w.staff.at(-1), /อ่านสถานะสนทนาไม่ได้/, at); assert.equal(config(w).read_hold_psids, "|A|", at);
  }
  const w = shipped(null, { fail: { missing: true, substitute: false } }); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight"); assert.equal(w.staff.length, 0); assert.equal(w.sent.length, 1);
  const s = new World().scenario; assert.doesNotMatch(JSON.stringify(s), /unreadable/); for (const m of s.modules.filter((x) => x.module === "builtin:Resume")) assert.deepEqual(m.config.mapper, {}, `module ${m.id}: nothing may depend on a value set in Resume`);
});
locked("N1.9 the error details cannot be worked out: staff are told and the bot pauses all the same", () => {
  const why = new World().scenario.modules.find((m) => m.label === "อ่านรายละเอียด Error").id;
  for (const telegram of [undefined, true]) for (const substitute of [true, false]) {
    const w = shipped(null); w.photo("A"); w.fail = { module: 3, telegram, substitute, error: { type: "DataError", code: 1, message: "boom" } }; const call = w.call.bind(w); w.call = (m, ctx) => { if (m.id === why) throw new Error("the formula failed"); return call(m, ctx); }; w.text("A", "10 กรัม");
    const t = telegram ? ALERTS(w)[0].alert_text : w.staff.at(-1); assert.deepEqual(errorOf(t), [NONE, NONE, NONE]); assert.equal(line(t, "PSID"), "A"); assert.equal(line(t, "รายละเอียด"), "มีสถานะเดิมอยู่ แต่อ่านไม่ได้"); assert.equal(config(w).read_hold_psids, "|A|"); assert.equal(w.sent.length, 1);
  }
});

// ---- F8: staff answer by hand in the same delivery, behind the first event
const INBOX = "__PAGE_INBOX_APP_ID__", echoTo = (id, app_id, page = "__PAGE_ID__") => ({ sender: { id: page }, recipient: { id }, timestamp: NOW.getTime(), message: { mid: `e-${id}-${app_id}`, text: "ค่ะ", is_echo: true, ...(app_id ? { app_id } : {}) } });
const pic = (id, mid = "p9") => from(id, { mid, attachments: [{ type: "image", payload: { url: "https://cdn.test/9.jpg" } }] }), words = (id, text, mid = "t9") => from(id, { mid, text });
const batch = (w, ...events) => w.meta({ object: "page", entry: [page1(...events)] });
const FIRST = { weight: () => words("A", "10 กรัม"), photo: () => pic("A"), question: () => words("A", "รับซื้อทองไหม"), "asks for staff": () => words("A", "แอดมิน") };
const UNPAUSED = new World().scenario.modules.find((m) => m.label === "พนักงานตอบเองในชุดเดียวกัน → บอทพัก 30 นาที")?.id;
locked("F8.1 staff answered the same customer further on in the delivery: the bot says nothing, asks no AI and pauses", () => {
  for (const [name, first] of Object.entries(FIRST)) for (const app of [undefined, INBOX]) for (const known of [true, false]) for (const [how, entry] of Object.entries({
    second: [page1(first(), echoTo("A", app))], "another entry": [page1(first()), page1(echoTo("A", app))], "behind other echoes": [page1(first(), echoTo("Z", 5), echoTo("A", 5), echoTo("A", app))],
  })) {
    const at = `${name}, ${app}, ${known}, ${how}`, w = shipped(seen("gold", "750")); if (known) w.photo("A"); const sent = w.sent.length; w.meta({ object: "page", entry });
    assert.deepEqual([w.sent.length, w.visionCalls.length, w.staff.length], [sent, 0, 0], at); assert.equal(w.state("A").status, "human", at); assert.equal(w.state("Z"), undefined, at);
    w.text("A", "10 กรัม"); w.photo("A"); w.minutes(29); w.text("A", "รับซื้อทองไหม"); assert.deepEqual([w.sent.length, w.visionCalls.length], [sent, 0], at);
    w.minutes(2); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight", at); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 1, at);
  }
});
locked("F8.2 staff answered other customers in the delivery: each of them is paused, the first one is served", () => {
  for (const first of [words("A", "10 กรัม"), echoTo("A"), echoTo("A", 5), from("A", null, { read: { watermark: 1 } })]) {
    const w = shipped(seen("gold", "750")); for (const id of ["A", "B", "D"]) w.photo(id); const [sent, day] = [w.sent.length, w.state("B").day_count]; batch(w, first, echoTo("B"), echoTo("C", INBOX), echoTo("D", 5));
    assert.equal(w.visionCalls.length, first.message?.text === "10 กรัม" ? 1 : 0); assert.deepEqual(["B", "C", "D"].map((id) => w.state(id)?.status), ["human", "human", "waiting_weight"]); assert.equal(w.state("B").day_count, day, "the day's photo count is kept");
    const n = [w.sent.length, w.visionCalls.length]; for (const id of ["B", "C"]) { w.text(id, "10 กรัม"); w.photo(id); w.text(id, "รับซื้อทองไหม"); } assert.deepEqual([w.sent.length, w.visionCalls.length], n); assert.ok(w.sent.slice(sent).every((x) => x.to === "A"));
  }
});
locked("F8.3 a reply inside a delivery leaves the same state as one that comes alone", () => {
  const go = (together) => { const w = shipped(null); w.photo("A"); w.photo("B"); together ? batch(w, echoTo("Z", 5), echoTo("B")) : batch(w, echoTo("B")); const { status, human_until_ts, day_ts, day_count, expires_ts, record_key, page_id } = w.state("B"); return { status, human_until_ts, day_ts, day_count, expires_ts, record_key, page_id }; };
  assert.deepEqual(go(true), go(false));
});
locked("F8.4 only staff of this page pause the bot: not its own echoes, another page, or what a customer types", () => {
  for (const other of [echoTo("A", 5), echoTo("A", undefined, "OTHER"), echoTo("B", 5)]) { const w = shipped(seen("gold", "750")); w.photo("A"); batch(w, words("A", "10 กรัม"), other); if (other.sender.id !== "OTHER") assert.equal(w.visionCalls.length, 1); assert.notEqual(w.state("A").status, "human"); assert.equal(w.state("B"), undefined); }
  const p = shipped(null); batch(p, words("A", "รับซื้อทองไหม"), echoTo("Z", 5), { sender: { id: "__PAGE_ID__" }, recipient: { id: "B" }, timestamp: 1, reaction: { emoji: "x" } }); assert.equal(p.state("B"), undefined, "an event of the page that is not a message"); assert.equal(p.sent.length, 1);
  for (const t of TRICKS) { const w = shipped(null); batch(w, words("A", "รับซื้อทองไหม"), words("B", t)); assert.equal(w.sent.length, 1, t); assert.equal(w.state("B"), undefined, t); assert.match(w.staff[0], /ไม่ได้อ่าน 1 รายการ/, t); }
});
locked("F8.5 the pause cannot be saved, or it is unclear whom staff answered: the bot stays silent and staff are told", () => {
  for (const [name, first] of Object.entries(FIRST)) for (const app of [undefined, INBOX]) for (const telegram of [undefined, true]) {
    const w = shipped(seen("gold", "750")); w.photo("A"); w.fail = { kairichy_precious_state: UNPAUSED, telegram }; batch(w, first(), echoTo("A", app)); assert.deepEqual([w.sent.length, w.visionCalls.length], [1, 0], name);
    const said = telegram ? ALERTS(w).map((x) => x.alert_text) : w.staff; assert.equal(said.length, 2, name); assert.match(said[0], /พักบอทไม่สำเร็จ.*\nPSID: A\n/); assert.match(said[1], /พนักงานตอบในกล่องข้อความพร้อมกับข้อความนี้[^]*\nPSID: A\n/);
  }
  const w = shipped(seen("gold", "750")); w.photo("A"); batch(w, words("A", "10 กรัม"), echoTo("A", 5), echoTo("B")); assert.equal(w.visionCalls.length, 0); assert.equal(w.staff.length, 1); assert.equal(line(w.staff[0], "PSID"), "A"); assert.equal(w.state("B").status, "human"); assert.equal(w.state("A").status, "waiting_weight");
  const u = shipped(null); u.photo("A"); u.fail.module = 3; batch(u, words("A", "10 กรัม"), echoTo("A")); assert.equal(u.sent.length, 1); assert.equal(u.staff.length, 1); assert.match(u.staff[0], /อ่านสถานะสนทนาไม่ได้/); assert.equal(u.state("A").status, "human");
});
locked("F8.6 stopped before or after any module, then delivered again: nobody whom staff answered hears from the bot", () => {
  const go = () => { const w = shipped(seen("gold", "750")); w.photo("A"); w.photo("B"); return w; }, events = () => [words("A", "10 กรัม"), echoTo("B"), echoTo("A"), echoTo("C")];
  const w0 = go(), ran = []; const call = w0.call.bind(w0); w0.call = (m, ctx) => { ran.push(m.id); return call(m, ctx); }; batch(w0, ...events()); assert.equal(ran.filter((id) => id === UNPAUSED).length, 3);
  for (const id of new Set(ran)) for (const when of ["before", "after"]) { const w = go(); w.stop = { id, when }; batch(w, ...events()); batch(w, ...events()); assert.deepEqual([w.sent.length, w.visionCalls.length], [2, 0], `${when} ${id}`); assert.deepEqual(["A", "B", "C"].map((x) => w.state(x).status), ["human", "human", "human"]); }
});
unlocked("F8.7 a price that waits for approval is refused once staff answered in a delivery with other events", () => {
  for (const first of [words("Z", "สวัสดี"), echoTo("Z", 5), words("A", "ขอบคุณ")]) { const w = ask(world(seen("gold", "750"), { mode: PILOT })); batch(w, first, echoTo("A")); w.press(); assert.equal(quoted(w).length, 0); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา: รายการนี้ปิดแล้ว/); }
});

// ---- N2: a price was sent and the answer got lost
const NOT_SENT = /ไม่สำเร็จ|ไม่ถึงลูกค้า|ปฏิเสธ/;
unlocked("N2.1 no answer from Messenger, whether the price arrived or not: send_unconfirmed, the owner's words, never a second price", () => {
  for (const [send, arrived] of [["late", 1], [true, 0]]) {
    const w = pilot1(); w.fail.send = send; const n = w.staff.length; w.press(); assert.equal(quoted(w).length, arrived); assert.equal(w.history()[0].delivery, "send_unconfirmed"); assert.equal(w.history()[0].decision, "APPROVED"); assert.equal(w.staff.length, n + 1); const t = w.staff.at(-1); assert.ok(t.includes(UNSURE)); assert.equal(line(t, "PSID"), "A"); assert.doesNotMatch(t, NOT_SENT); assert.doesNotMatch(t, SAID_SENT);
    w.fail = {}; for (let i = 0; i < 3; i++) { w.press(); assert.equal(quoted(w).length, arrived, "never sent again"); assert.ok(w.staff.at(-1).includes(UNSURE)); assert.doesNotMatch(w.staff.at(-1), NOT_SENT); } w.text("A", "สวัสดี"); w.minutes(600); w.text("A", "สวัสดี"); assert.equal(quoted(w).length, arrived);
  }
});
unlocked("N2.2 a clear refusal is a failure of its own; any code that may come with a delivered message is not", () => {
  for (const code of [10, 100, 190, 200, 551]) { const w = pilot1(); w.fail.send = code; w.press(); assert.equal(w.history()[0].delivery, "send_failed", `${code}`); assert.match(w.staff.at(-1), new RegExp(`ราคาไม่ถึงลูกค้า \\(รหัส ${code}\\)`)); assert.ok(!w.staff.at(-1).includes(UNSURE)); w.fail = {}; w.press(); assert.equal(quoted(w).length, 0, "not sent again by itself"); assert.match(w.staff.at(-1), /ปฏิเสธการส่ง ราคาไม่ถึงลูกค้า ระบบไม่ส่งซ้ำ/); }
  for (const [code, status] of [[1, 400], [2, 500], [4, 400], [613, 400], [1200, 400], [5510, 400], [0, 502]]) { const w = pilot1(); w.fail = { send: code, status }; w.press(); assert.equal(w.history()[0].delivery, "send_unconfirmed", `${code}`); assert.ok(w.staff.at(-1).includes(UNSURE)); assert.doesNotMatch(w.staff.at(-1), NOT_SENT); }
  const ok = pilot1(); ok.press(); assert.equal(ok.history()[0].delivery, "staff_approved"); assert.match(ok.staff.at(-1), SAID_SENT);
});
unlocked("N2.3 the same with Telegram or the history store down: the outcome is kept or told, and is never called a failure", () => {
  for (const send of ["late", true]) { const w = pilot1(); w.fail = { send, telegram: true }; w.press(); assert.ok(ALERTS(w).some((a) => a.alert_text.includes(UNSURE))); assert.equal(w.history()[0].delivery, "send_unconfirmed"); }
  const w = pilot1(), save = w.scenario.modules.find((m) => m.label === "บันทึกว่ายืนยันการส่งไม่ได้").id; w.fail = { send: "late", module: save }; w.press(); assert.equal(w.history()[0].delivery, "sending"); w.fail = {}; w.press(); assert.equal(quoted(w).length, 1); assert.ok(w.staff.at(-1).includes(UNSURE));
  for (const [send, says] of [[551, /ราคาไม่ถึงลูกค้า/], [1, /ยืนยันไม่ได้ว่าราคาถึงลูกค้า/]]) { const v = pilot1(); v.fail = { send, module: 324 }; v.press(); assert.match(v.staff.at(-1), says); assert.match(v.staff.at(-1), /ลงประวัติไม่สำเร็จ/); }
});
unlocked("N2.4 automatic replies: a lost answer is not called a failure either", () => { const w = world(seen("gold", "750")); w.photo("A"); w.fail.send = "late"; w.text("A", "10 กรัม"); assert.equal(quoted(w).length, 1); assert.ok(w.staff.at(-1).includes(UNSURE)); assert.doesNotMatch(w.staff.at(-1), NOT_SENT); });

// ---- TR: a run breaks off around a notice to staff (the cases of the Telegram Recovery design, on the one note per run).
// The follow-up says itself that staff may have had the matter already
const UNREAD_METAL = seen("unknown", ""), FOLLOW = /ติดตาม.*อาจเคยได้รับแจ้งแล้ว/, plain = (t) => t.replace(/\d\d\/\d\d\/\d{4}.*/g, "");
const NOTICES = {
  "asks for staff": [seen("gold", "750"), (w) => w.photo("A"), (w) => w.text("A", "ไม่ทราบ")],
  "AI limit": [seen("gold", "750"), (w) => { w.photo("A"); config(w).ai_limit_day = 0; }, (w) => w.text("A", "10 กรัม")],
  "day quota": [seen("gold", "750"), (w) => { w.photo("A"); Object.assign(w.state("A"), { status: "done", day_count: 5 }); }, (w) => w.photo("A")],
  "turn taken": [seen("gold", "750"), (w) => { w.photo("A"); w.fail.module = 491; }, (w) => w.text("A", "10 กรัม")],
  "not reserved": [seen("gold", "750"), (w) => { w.photo("A"); w.fail.module = 290; }, (w) => w.text("A", "10 กรัม")],
  "AI down": [seen("gold", "750"), (w) => { w.photo("A"); w.fail.vision = true; }, (w) => w.text("A", "10 กรัม")],
  "AI answer unreadable": ["x", (w) => w.photo("A"), (w) => w.text("A", "10 กรัม")],
  "old result": [seen("gold", "750"), (w) => { w.photo("A"); w.stop = { id: 44, when: "after" }; w.text("A", "10 กรัม"); w.text("Z", "x"); }, (w) => w.text("A", "10 กรัม")],
  "fresh report": [seen("gold", "750"), (w) => w.photo("A"), (w) => w.text("A", "10 กรัม")],
  "report after the metal was named": [UNREAD_METAL, (w) => { w.photo("A"); w.text("A", "10 กรัม"); }, (w) => w.text("A", "ทอง 18K")],
  "job left open": [seen("gold", "750"), (w) => { w.photo("A"); w.stop = { id: 31, when: "after" }; w.text("A", "10 กรัม"); w.minutes(42); }, (w) => w.text("B", "สวัสดี")],
};
const noticeRun = ([vision, before, step]) => { const w = shipped(vision), ran = []; const call = w.call.bind(w); w.call = (m, ctx) => { ran.push(m); return call(m, ctx); }; before(w); w.queue = []; step(w); const [event] = w.queue; w.queue = null; ran.length = w.staff.length = w.sent.length = 0; return { w, event, ran, ai: w.visionCalls.length }; };
const isStaff = (m) => m.module === "telegram:SendReplyMessage";
const checkNotice = ({ w, ai }, name) => {
  const texts = w.staff.map(plain); assert.ok(texts.length > 0, `${name}: staff never told`); assert.equal(new Set(texts).size, texts.length, `${name}: the same notice twice`);
  const said = w.sent.map((x) => x.to + x.text); assert.equal(new Set(said).size, said.length, `${name}: the customer was told twice`); assert.ok(w.visionCalls.length - ai <= 1, `${name}: a second AI request`);
  assert.deepEqual([config(w).run_open, config(w).run_open_mid].map((x) => x ?? "-"), ["-", "-"], `${name}: a note is left`); assert.equal(quoted(w).length, 0, name);
};
locked("TR.1 stopped before or after any module of any notice, then the same event again: never the same notice twice, never silence", () => {
  let tried = 0;
  for (const [name, path] of Object.entries(NOTICES)) { const clean = noticeRun(path); clean.w.deliver(clean.event); assert.ok(clean.w.staff.length > 0, name); assert.ok(!clean.w.staff.some((t) => FOLLOW.test(t)), name); checkNotice(clean, name);
    const n = clean.w.staff.length; for (let i = 0; i < 3; i++) clean.w.deliver(clean.event); assert.equal(clean.w.staff.length, n, `${name}: a finished run adds nothing`);
    for (const id of new Set(clean.ran.map((m) => m.id))) for (const when of ["before", "after"]) { const go = noticeRun(path); go.w.stop = { id, when }; go.w.deliver(go.event); if (go.w.stop) continue; tried++; go.w.fail = {}; for (let i = 0; i < 3; i++) go.w.deliver(go.event); checkNotice(go, `${name}, ${when} ${id}`); } }
  assert.ok(tried > 150, `${tried} stops`);
});
locked("TR.2 before, during and after the sending itself, resumed by the same event or by a new message", () => {
  for (const [name, path] of Object.entries(NOTICES)) { const probe = noticeRun(path); probe.w.deliver(probe.event);
    for (const { id } of probe.ran.filter(isStaff)) for (const when of ["before", "during", "after"]) for (const again of ["same", "new"]) {
      const go = noticeRun(path), { w, event } = go, at = `${name}, ${when} ${id}, ${again}`;
      if (when === "during") { const call = w.call.bind(w); let cut = false; w.call = (m, ctx) => { const out = call(m, ctx); if (m.id === id && !cut) { cut = true; w.stop = { id, when: "after" }; } return out; }; } // it arrived, and the run ended before the answer
      else w.stop = { id, when };
      w.deliver(event); assert.equal(w.stop, null, at); w.fail = {}; const before = w.staff.length; if (again === "same") w.deliver(event); else { w.minutes(1); w.text(name === "job left open" ? "B" : "A", "ขอถามหน่อย"); }
      checkNotice(go, at); if (when !== "before" && name !== "fresh report") assert.ok(w.staff.slice(before).every((t) => FOLLOW.test(t) || /รายการก่อนหน้าหยุดกลางคัน/.test(t)), at);
    } }
});
locked("TR.3 the notice arrives but Telegram's answer is lost: the run goes on, told once, a copy is kept", () => {
  for (const [name, path] of Object.entries(NOTICES)) { const probe = noticeRun(path); probe.w.deliver(probe.event); const { id } = probe.ran.filter(isStaff).at(-1);
    const go = noticeRun(path), { w, event } = go, call = w.call.bind(w); w.call = (m, ctx) => { const out = call(m, ctx); if (m.id === id) throw new Error("timeout"); return out; }; for (let i = 0; i < 3; i++) w.deliver(event); checkNotice(go, name); assert.equal(ALERTS(w).length, 1, name); }
});
const note = (label) => { const [m, ...more] = new World().scenario.modules.filter((x) => x.label === label); assert.equal(more.length, 0, label); return m.id; };
const NOTED = "จดว่ากำลังดูแลข้อความนี้", WIPED = "ดูแลข้อความนี้จบแล้ว", TOLD = "แจ้งข้อความที่ระบบหยุดกลางคัน", SHUT = "ปิดข้อความค้างที่แจ้งแล้ว และพักบอทกับลูกค้ารายนี้ 30 นาที";
locked("TR.4 after a break the bot does not go on with the item next to staff: it is kept, no AI, no answer, and staff can take it over", () => {
  const cut = () => { const w = shipped(seen("gold", "750")); w.photo("A"); const item = w.state("A").item_id; w.stop = { id: 24, when: "after" }; w.text("A", "ไม่ทราบ"); assert.equal(config(w).run_open, "A"); assert.equal(w.state("A").item_id, item); assert.ok(w.state("A").photo_url); return [w, item]; };
  for (const step of [(w) => w.text("A", "10 กรัม"), (w) => w.photo("A"), (w) => w.text("A", "สวัสดี")]) {
    const [w, item] = cut(), sent = w.sent.length, n = w.staff.length; step(w); assert.equal(w.staff.length, n + 1); assert.match(w.staff.at(-1), FOLLOW); assert.match(w.staff.at(-1), /PSID: A\n/);
    w.text("A", "10 กรัม"); assert.equal(w.staff.length, n + 2, "what comes during the pause goes to staff"); assert.match(w.staff.at(-1), /ระหว่างพักบอท/); assert.equal(w.visionCalls.length, 0); assert.equal(w.sent.length, sent); assert.equal(w.state("A").item_id, item);
    w.photo("B"); w.text("B", "10 กรัม"); assert.equal(w.visionCalls.length, 1, "another customer is served"); w.minutes(31); w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.filter((m) => m.to === "A").length, sent + 1, "back to normal");
  }
  const [w] = cut(); w.event("A", { text: "ค่ะ", is_echo: true }); assert.equal(w.state("A").status, "human"); const n = [w.staff.length, w.sent.length]; w.text("A", "10 กรัม"); assert.deepEqual([w.staff.length, w.sent.length], n);
});
locked("TR.5 the note cannot be written, wiped or closed: the customer is served, and each failure is reported", () => {
  for (const label of [NOTED, WIPED]) { const w = shipped(null); w.photo("A"); w.fail.module = note(label); w.text("A", "ไม่ทราบ"); assert.equal(w.staff.filter((t) => /ส่งต่อพนักงาน\n/.test(t)).length, 1, label); assert.equal(w.staff.filter((t) => /ไม่สำเร็จ.*\nPSID: A$/.test(t)).length, 1, label); assert.equal(w.staff.length, 2, label); assert.equal(w.sent.length, 2, label); assert.equal(w.state("A").status, "handover", label); }
  const w = stoppedBeforeSending(); w.fail.module = note(SHUT); w.text("C", "สวัสดี"); assert.equal(w.staff.length, 2); assert.match(w.staff[0], FOLLOW); assert.match(w.staff[1], /ปิดข้อความค้างไม่สำเร็จ.*\nPSID: A$/);
});
locked("TR.6 a job left open is closed before staff are told: AI stays off, money stays booked, and a second break is followed up once", () => {
  for (const when of ["before", "after"]) { const w = shipped(seen("gold", "750")); w.photo("A"); w.stop = { id: 31, when: "after" }; w.text("A", "10 กรัม"); const thb = config(w).ai_month_thb; w.minutes(42); w.stop = { id: 325, when }; w.text("B", "สวัสดี"); assert.equal(config(w).ai_job_status, "LOST"); assert.equal(config(w).ai_month_thb, thb); assert.notEqual(config(w).ai_hold, "OK");
    w.photo("C"); w.text("C", "10 กรัม"); assert.equal(w.visionCalls.length, 1); assert.equal(config(w).ai_job_status, "LOST"); const told = w.staff.filter((t) => FOLLOW.test(t)); assert.equal(told.length, 1); assert.match(told[0], /PSID: A\n/); assert.equal(config(w).ai_month_thb, thb); }
});
unlocked("TR.7 a report with an approve button, cut off before it was written down: the button sends no price", () => {
  const w = world(UNREAD_METAL, { mode: PILOT }); w.photo("A"); w.text("A", "10 กรัม"); w.stop = { id: 67, when: "after" }; w.text("A", "ทอง 18K"); assert.equal(w.stop, null); w.press(); assert.equal(quoted(w).length, 0); w.text("A", "ขอถามหน่อย"); assert.ok(w.staff.some((t) => FOLLOW.test(t))); w.press(); assert.equal(quoted(w).length, 0);
});
locked("TR.8 broken twice, at every pair of places: staff hear of it, nothing but the follow-up can come twice, no answer twice, one AI request at most", () => {
  let tried = 0, repeated = 0; const ids = [...["แจ้งรายการที่ค้าง", TOLD, SHUT, NOTED].map(note)];
  for (const name of ["asks for staff", "fresh report"]) { const path = NOTICES[name], clean = noticeRun(path); clean.w.deliver(clean.event); const ran = [...new Set(clean.ran.map((m) => m.id))];
    for (const id of ran) for (const when of ["before", "after"]) for (const second of ids) for (const then of ["before", "after"]) { const go = noticeRun(path); go.w.stop = { id, when }; go.w.deliver(go.event); go.w.stop = { id: second, when: then }; go.w.deliver(go.event); if (go.w.stop) continue; tried++; go.w.deliver(go.event); go.w.deliver(go.event); const at = `${name}, ${when} ${id}, then ${then} ${second}`;
      // the one place where a notice repeats: the follow-up went out and the run ended before the note was closed. It says itself that staff may have had it
      if ((second === ids[1] && then === "after") || (second === ids[2] && then === "before")) { const told = go.w.staff.map((t, i) => [t, i]).filter(([t]) => FOLLOW.test(t)); assert.equal(told.length, 2, at); go.w.staff.splice(told[1][1], 1); repeated++; }
      checkNotice(go, at); } }
  assert.ok(tried > 100 && repeated > 0 && repeated < tried, `${tried} ${repeated}`);
});
locked("TR.9 nothing broke off: no follow-up in any conversation, with sequential processing on or off", () => {
  for (const sequential of [true, false]) { let k = 7; const pick = (n) => (k = (k * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 20; i++) { const w = shipped(i % 2 ? seen("gold", "750") : UNREAD_METAL); w.queue = []; for (let j = 0; j < 7; j++) { const who = "ABC"[pick(3)], x = pick(5); if (x) w.text(who, ["รับซื้อทองไหม", "10 กรัม", "ไม่ทราบ", "สวัสดี"][x - 1]); else w.photo(who); } w.flush({ sequential }); assert.ok(!w.staff.some((t) => FOLLOW.test(t)), `${sequential} ${i}`); assert.equal(config(w).run_open_mid ?? "-", "-"); } }
});
both("TR.10 Make's rules for wiring: whole numbers for modules and router arms, arms from 0 without gaps, every link leads somewhere, one trigger", () => {
  const mods = new World().scenario.modules, ids = new Set(mods.map((m) => m.id)), arms = {}; assert.equal(ids.size, mods.length); assert.equal(mods.filter((m) => m.root === "main").length, 1);
  for (const m of mods) { assert.ok(Number.isInteger(m.id) && m.id > 0); assert.equal([m.root, m.follows, m.parent].filter((x) => x !== undefined).length, 1, `${m.id}`); if (m.follows !== undefined) assert.ok(ids.has(m.follows), `${m.id}`); if (m.parent) { assert.ok(ids.has(m.parent.moduleId), `${m.id}`); if (m.parent.kind === "route") (arms[m.parent.moduleId] ??= []).push(m.parent.index); } }
  for (const [router, list] of Object.entries(arms)) assert.deepEqual(list.sort((a, b) => a - b), list.map((_, i) => i), `router ${router}`);
  const at = (id) => mods.find((m) => m.id === id).parent.index, entry = [326, 900, 379, 800, 903, 3, 904].map(at); assert.deepEqual(entry, [...entry].sort((a, b) => a - b), "job left open, leftover note, unread, staff echoes, note, the work, wipe"); assert.equal(at(904), arms[2].length - 1);
});

// ---- RC: two runs side by side, a run that comes back late, a lock left behind (2026-12-30, E1 and E2).
// ON = one event at a time, in both orders. OFF = the first run is held before each of its steps in turn while the other
// goes through to its end, in both orders, and both in step. The simulator shows orders, not how often Make runs into them.
const RC = { ON: true, OFF: false }, MIN = (w) => w.now.getTime() / 1000;
const drain = (run) => { for (const _ of run); };
const eachOrder = (sequential, make, acts, check) => {
  let tried = 0; const start = () => { const w = make(); w.queue = []; for (const act of acts) act(w); const hooks = w.queue; w.queue = null; return [w, hooks]; };
  const done = (w, at) => { tried++; check(w, at); };
  if (sequential) for (const [x, y] of [[0, 1], [1, 0]]) { const [w, h] = start(); drain(w.run(h[x])); drain(w.run(h[y])); done(w, `one after the other, ${x} first`); }
  else { for (const [x, y] of [[0, 1], [1, 0]]) for (let held = 1; ; held++) { const [w, h] = start(), a = w.run(h[x]); let over = false; for (let i = 0; i < held && !over; i++) over = a.next().done; if (over) break; drain(w.run(h[y])); drain(a); done(w, `${x} held at step ${held}`); }
    const [w, h] = start(); w.queue = h; w.flush({ sequential: false }); done(w, "in step"); }
  return tried;
};
const photoOf = (mid) => (w, id = "A") => w.event(id, PIC(mid)), textOf = (mid, text) => (w, id = "A") => w.event(id, { mid, text }), echoOf = (mid) => (w, id = "A") => w.event(id, { mid, text: "ค่ะ", is_echo: true });
const inUse = (w, mid, id = "A") => JSON.stringify(w.visionCalls).includes(`/${mid}.jpg`) || (["waiting_weight", "waiting_purity"].includes(w.state(id)?.status) && JSON.stringify(w.state(id)).includes(`/${mid}.jpg`));
const NOT_USED = /รูปที่ระบบไม่ได้ใช้ประเมิน|ลูกค้าส่งรูปเพิ่มระหว่างประเมิน/;
const staffKnow = (w, from, about, id = "A") => w.staff.slice(from).some((t) => new RegExp(`PSID: ${id}(\\n|$)`).test(t) && about.test(t));
const aiOpen = (w) => { const c = config(w); assert.ok(["OK", "", undefined].includes(c.ai_hold), `ai_hold: ${c.ai_hold}`); assert.notEqual(c.ai_job_status, "RESERVED"); assert.notEqual(c.ai_job_status, "LOST"); };
const readyFor = (...who) => () => { const w = shipped(seen("gold", "750")); w.aiSeconds = 20; for (const id of who) photoOf(`p${id}`)(w, id); return w; };
const servedByAi = (w, id) => { const n = w.visionCalls.length; photoOf(`later${id}`)(w, id); textOf(`w${id}later`, "7 กรัม")(w, id); assert.equal(w.visionCalls.length, n + 1, `${id} gets no AI`); assert.equal(w.state(id).status, "staff_review"); };

for (const [mode, sequential] of Object.entries(RC)) {
  locked(`RC.A ${mode}: two customers send their weight at once: one AI request at a time, nothing mixed, nobody loses the AI over the other`, () => {
    const n = eachOrder(sequential, readyFor("A", "B"), [(w) => textOf("wA", "10 กรัม")(w, "A"), (w) => textOf("wB", "20 กรัม")(w, "B")], (w, at) => {
      assert.equal(w.aiMax, 1, at); assert.equal(new Set(w.order).size, w.order.length, at); aiOpen(w); assert.equal(w.staff.filter((t) => /รายการก่อนหน้าหยุดกลางคัน/.test(t)).length, 0, at);
      for (const [id, grams] of [["A", 10], ["B", 20]]) { const s = w.state(id), h = w.history().filter((x) => x.psid === id); assert.match(s.status, /^(staff_review|handover)$/, at); assert.ok(w.staff.some((t) => t.includes(s.item_id) && t.includes(`PSID: ${id}`)), at); if (s.status === "staff_review") assert.deepEqual(h.map((x) => [x.item_id, x.weight_grams]), [[s.item_id, grams]], at); }
      if (sequential) assert.equal(w.visionCalls.length, 2, at); else assert.ok(w.visionCalls.length >= 1, at); servedByAi(w, "C");
    });
    assert.ok(n >= (sequential ? 2 : 30));
  });
  locked(`RC.A2 ${mode}: a message of B while the AI works for A: A's job is not called broken and the AI stays open for everybody`, () => {
    eachOrder(sequential, readyFor("A"), [(w) => textOf("wA", "10 กรัม")(w, "A"), (w) => textOf("h1", "สวัสดี")(w, "B")], (w, at) => { assert.equal(w.visionCalls.length, 1, at); assert.equal(w.state("A").status, "staff_review", at); aiOpen(w); assert.ok(!w.staff.some((t) => /รายการก่อนหน้าหยุดกลางคัน/.test(t)), at); assert.deepEqual(book(w).slice(0, 2), ["DONE", 1], at); servedByAi(w, "C"); });
  });
  locked(`RC.B ${mode}: a photo while the AI works: the AI got it, it opens the next item, or staff are told that it was not used`, () => {
    eachOrder(sequential, readyFor("A"), [textOf("wA", "10 กรัม"), photoOf("extra")], (w, at) => { assert.ok(w.visionCalls.length === 1 || staffKnow(w, 0, /อาจยังไม่ได้ประมวลผล/), `${at}: the weight is gone and nobody knows`); aiOpen(w); assert.ok(inUse(w, "extra") || staffKnow(w, 0, NOT_USED) || staffKnow(w, 0, /อาจยังไม่ได้ประมวลผล/), `${at}: the photo is gone and nobody knows`); });
  });
  locked(`RC.D ${mode}: staff answer while the bot works: their pause holds, and it ends on time`, () => {
    for (const [name, make, act] of [["weight", readyFor("A"), textOf("wA", "10 กรัม")], ["question", () => shipped(null), textOf("g1", GOLD)]]) eachOrder(sequential, make, [echoOf("e1"), act], (w, at) => {
      assert.ok(w.state("A").human_until_ts > MIN(w), `${name}, ${at}: the pause is gone`); const n = w.sent.length; textOf("g8", GOLD)(w); assert.equal(w.sent.length, n, `${name}, ${at}: the bot speaks next to staff`);
      w.minutes(125); textOf("g9", GOLD)(w); assert.equal(w.sent.length, n + 1, `${name}, ${at}: not back after the pause`); });
  });
  locked(`RC.H ${mode}: what a run read before never overwrites what another run saved`, () => {
    eachOrder(sequential, () => shipped(null), [textOf("g1", GOLD), photoOf("p1")], (w, at) => assert.ok(inUse(w, "p1") || staffKnow(w, 0, /อาจยังไม่ได้ประมวลผล/), `question and photo, ${at}`));
    eachOrder(sequential, readyFor("A"), [textOf("wA", "10 กรัม"), textOf("g1", GOLD)], (w, at) => { assert.ok(w.visionCalls.length ? /^(staff_review|handover)$/.test(w.state("A").status) : w.state("A").status === "handover" || staffKnow(w, 0, /อาจยังไม่ได้ประมวลผล/), `weight and question, ${at}: ${w.state("A").status}`); });
    // the session ran out while the AI worked, and the customer opened a new item
    if (!sequential) { const w = readyFor("A")(); w.minutes(29); w.queue = []; textOf("wA", "10 กรัม")(w); const run = w.run(w.queue[0]); w.queue = null; while (!w.visionCalls.length) run.next(); w.minutes(5); photoOf("next")(w); const item = w.state("A").item_id; drain(run); assert.equal(w.state("A").item_id, item); assert.equal(w.state("A").status, "waiting_weight"); assert.ok(inUse(w, "next")); assert.ok(staffKnow(w, 0, NOT_USED)); }
  });
  locked(`RC.K ${mode}: 100 customers at once: every photo and weight stays with its customer, and everybody gets the AI's report or staff`, () => {
    const w = shipped(seen("gold", "750")), all = ids(100); w.aiSeconds = 20; w.queue = []; for (const id of all) w.photo(id); w.flush({ sequential }); for (const id of all) assert.match(w.state(id).photo_url, new RegExp(`cdn\\.test/${id}/`), id);
    w.queue = []; for (const id of all) w.text(id, `${grams(id)} กรัม`); w.flush({ sequential }); assert.equal(w.aiMax, 1); aiOpen(w); const served = [...new Set(asked(w))]; assert.equal(served.length, w.visionCalls.length); own(w, served); if (sequential) assert.equal(served.length, 10, "the daily limit");
    else assert.ok(served.length >= 1); toStaff(w, all.filter((id) => !served.includes(id)), /AI/); assert.equal(new Set(all.map((id) => w.state(id).item_id)).size, 100); assert.equal(w.history().length, served.length); assert.ok(w.sent.every((m) => !/บาท/.test(m.text)));
    for (const t of w.staff) { const who = all.filter((id) => t.includes(w.state(id).item_id)); assert.ok(who.length <= 1); if (who.length) assert.match(t, new RegExp(`PSID: ${who[0]}(\\n|$)`)); }
  });
  unlocked(`RC.G ${mode}: the price of one item is approved twice at once: it goes out once, and both people hear what happened`, () => {
    eachOrder(sequential, pilot1, [(w) => w.press(w.buttons[0], { from: 777 }), (w) => w.press(w.buttons[0], { from: 888 })], (w, at) => { assert.equal(quoted(w).length, 1, at); assert.equal(w.history()[0].delivery, "staff_approved", at); assert.equal(w.staff.length, 3, `${at}: report and two answers`); w.press(w.buttons[0]); w.minutes(30); w.press(w.buttons[0]); assert.equal(quoted(w).length, 1, at); });
    const w = pilot1(); w.queue = []; for (let i = 0; i < 5; i++) w.press(w.buttons[0], { from: i % 2 ? 777 : 888 }); w.flush({ sequential }); assert.equal(quoted(w).length, 1); assert.equal(w.staff.length, 6);
  });
  unlocked(`RC.D2 ${mode}: staff answered while the AI worked: a later approval sends nothing`, () => {
    eachOrder(sequential, () => { const w = world(seen("gold", "750"), { mode: PILOT }); w.photo("A"); w.minutes(1); return w; }, [textOf("wA", "10 กรัม"), echoOf("e1")], (w, at) => { w.minutes(45); if (w.buttons.length) w.press(w.buttons[0]); assert.equal(quoted(w).length, 0, at); });
  });
}
locked("RC.C ON: two photos in a row stay in one item, in both orders and in the middle of an item", () => {
  eachOrder(true, () => shipped(seen("gold", "750")), [photoOf("p1"), photoOf("p2")], (w, at) => { assert.ok(inUse(w, "p1") && inUse(w, "p2"), at); textOf("w1", "10 กรัม")(w); assert.match(JSON.stringify(w.visionCalls), /p1\.jpg.*p2\.jpg|p2\.jpg.*p1\.jpg/); });
  eachOrder(true, readyFor("A"), [photoOf("p2"), photoOf("p3")], (w, at) => assert.ok(["pA", "p2", "p3"].every((m) => inUse(w, m)), at));
});
const photoLost = (w, mids) => mids.filter((m) => !inUse(w, m) && !w.staff.some((t) => NOT_USED.test(t) || /อาจยังไม่ได้ประมวลผล/.test(t)));
locked("RC.C OFF: two photos at once: a photo can only be lost unseen while both runs stand between their last read and their write", () => {
  for (const [make, mids, save] of [[() => shipped(null), ["p1", "p2"], 13], [readyFor("A"), ["p2", "p3"], 14]]) { const bad = []; eachOrder(false, make, mids.map((m) => photoOf(m)), (w, at) => { if (photoLost(w, mids).length) bad.push(at); }); assert.ok(bad.length <= 3, `${save}: ${bad.join(", ")}`); }
});
nodeTest("[SHIPPED] RC.C2 OFF: two photos at once are never lost unseen", { todo: "FAIL: needs a conditional write, which Make's Data Store does not document" }, () => {
  group = "SHIPPED"; for (const [make, mids] of [[() => shipped(null), ["p1", "p2"]], [readyFor("A"), ["p2", "p3"]]]) eachOrder(false, make, mids.map((m) => photoOf(m)), (w, at) => assert.deepEqual(photoLost(w, mids), [], at));
});
nodeTest("[SHIPPED] RC.A3 OFF: a customer whose greeting runs next to another customer's message is not paused", { todo: "FAIL: two runs share one note; the pause lasts 30 minutes at most and staff get every message meanwhile" }, () => {
  group = "SHIPPED"; eachOrder(false, readyFor("A"), [(w) => textOf("wA", "10 กรัม")(w, "A"), (w) => textOf("h1", "สวัสดี")(w, "B")], (w, at) => { const n = w.sent.length; textOf("g1", GOLD)(w, "B"); assert.equal(w.sent.length, n + 1, at); });
});
nodeTest("[SHIPPED] RC.D3 OFF: a staff reply next to a new photo always keeps its pause", { todo: "FAIL: needs a conditional write, which Make's Data Store does not document" }, () => {
  group = "SHIPPED"; eachOrder(false, () => shipped(null), [echoOf("e1"), photoOf("p1")], (w, at) => assert.ok(w.state("A").human_until_ts > MIN(w), at));
});
locked("RC.E ON: a run broke off with its job open: young = told once and left open, old = LOST, and its message never asks the AI again", () => {
  const w = readyFor("A", "B")(); w.stop = { id: 31, when: "after" }; textOf("wA", "10 กรัม")(w); const job = config(w).ai_job_request;
  for (let i = 0; i < 4; i++) { w.minutes(10); w.text("Z", "สวัสดี"); assert.equal(config(w).ai_job_status, "RESERVED", `${(i + 1) * 10} minutes`); } assert.equal(w.staff.length, 1); assert.match(w.staff[0], /งาน AI ของลูกค้ารายนี้ยังไม่ปิด/); assert.match(w.staff[0], /PSID: A\n/);
  w.minutes(2); w.text("Z", "สวัสดี"); assert.equal(config(w).ai_job_status, "LOST"); assert.equal(w.staff.length, 2); assert.equal(config(w).ai_month_thb, 99, "the money stays booked"); reopen(w); servedByAi(w, "C"); assert.notEqual(config(w).ai_job_request, job); textOf("wA", "10 กรัม")(w); assert.equal(w.visionCalls.length, 2); aiOpen(w);
});
locked("RC.E OFF: a job comes back after another one has started: it changes nothing of the new one, and staff hear of it", () => {
  for (const answer of [seen("gold", "750"), seen("unknown", ""), "x"]) { const w = readyFor("A", "C")(); w.queue = []; textOf("wA", "10 กรัม")(w); const old = w.run(w.queue[0]); w.queue = null; while (!w.visionCalls.length) old.next();
    w.minutes(42); w.text("Z", "สวัสดี"); assert.equal(config(w).ai_job_status, "LOST"); reopen(w); photoOf("c2")(w, "C"); w.queue = []; textOf("wC", "20 กรัม")(w, "C"); const now = w.run(w.queue[0]); w.queue = null; while (config(w).ai_job_status !== "RESERVED") now.next();
    const before = structuredClone(config(w)), n = w.staff.length; w.vision = answer; drain(old); const after = config(w); for (const f of Object.keys(before).filter((x) => /^ai_/.test(x))) assert.deepEqual(after[f], before[f], f); assert.ok(w.staff.slice(n).some((t) => /ไม่ใช่คำขอนี้แล้ว/.test(t) && /PSID: A/.test(t))); assert.ok(!w.staff.some((t) => /เกินเวลา/.test(t)), "in time when it booked: finished once, not handed over on top"); assert.ok(w.sent.filter((m) => m.to === "A").length <= 2, "one question for the photo, one answer to the weight"); if (answer?.metal_type === "gold") assert.equal(w.state("A").status, "staff_review");
    w.vision = seen("gold", "750"); drain(now); assert.deepEqual(book(w).slice(0, 2), ["DONE", 2]); assert.equal(w.state("C").status, "staff_review"); }
});
locked("RC.F ON: a lock left behind: staff take over while it is young, one item takes it over when it is old, and again if that one breaks off too", () => {
  const w = readyFor("A", "B")(); w.stop = { id: 491, when: "after" }; textOf("wA", "10 กรัม")(w); assert.ok(w.db.__DS_STATE__.has("ai_lock:2026-12:1")); textOf("wB", "20 กรัม")(w, "B"); assert.equal(w.visionCalls.length, 0); toStaff(w, ["B"], /ล็อก ai_lock:2026-12:1/);
  w.minutes(42); photoOf("p3")(w, "C"); const again = w.scenario.modules.find((m) => m.label === "รับช่วงล็อกที่ค้าง (สร้างได้ครั้งเดียว)").id; w.stop = { id: again, when: "after" }; textOf("wC", "30 กรัม")(w, "C"); assert.equal(w.visionCalls.length, 0); photoOf("p4")(w, "D"); textOf("wD", "40 กรัม")(w, "D"); assert.equal(w.visionCalls.length, 0, "taken over a moment ago"); toStaff(w, ["D"], /ล็อก/);
  w.minutes(42); servedByAi(w, "E"); servedByAi(w, "F"); assert.equal(config(w).ai_month_count, 2); assert.equal(w.aiMax, 1);
  const old = readyFor("A")(); old.db.__DS_STATE__.set("ai_lock:2026-12:1", { record_key: "ai_lock:2026-12:1", page_id: "__PAGE_ID__", status: "ai_lock", expires_ts: 0, created_at: NOW }); textOf("wA", "10 กรัม")(old); assert.equal(old.visionCalls.length, 1, "a lock of the version before, which had no end");
});
locked("RC.F OFF: an old lock is taken over by one run only, and its owner, back late, neither asks the AI nor books anything", () => {
  const left = () => { const w = readyFor("Z")(); w.stop = { id: 491, when: "after" }; textOf("wZ", "5 กรัม")(w, "Z"); w.minutes(42); for (const id of ["A", "B"]) photoOf(`p${id}`)(w, id); return w; };
  eachOrder(false, left, [(w) => textOf("wA", "10 กรัม")(w, "A"), (w) => textOf("wB", "20 กรัม")(w, "B")], (w, at) => { assert.equal(w.aiMax, 1, at); assert.ok(w.visionCalls.length >= 1, at); assert.equal(config(w).ai_month_count, w.visionCalls.length, at); aiOpen(w); for (const id of ["A", "B"]) assert.match(w.state(id).status, /^(staff_review|handover)$/, at); });
  // A has just taken the turn and stands still for 42 minutes; meanwhile B takes the old lock over and is served
  const w = readyFor("A")(), call = w.call.bind(w); let before; w.call = (m, ctx) => { const out = call(m, ctx); if (m.id === 491 && !before) { before = true; w.minutes(42); servedByAi(w, "B"); before = structuredClone(config(w)); } return out; }; textOf("wA", "10 กรัม")(w); assert.equal(w.visionCalls.length, 1); assert.deepEqual(book(w), [before.ai_job_status, before.ai_day_count, before.ai_month_thb, before.ai_month_left_thb]); toStaff(w, ["A"], /จองวงเงิน AI ไม่สำเร็จ/);
});
locked("RC.I a pause belongs to one customer: another customer's pause neither extends nor ends it", () => {
  const w = shipped(null), broken = (id, mid) => { w.fail.read = STATE; textOf(mid, GOLD)(w, id); w.fail = {}; }, answered = (id, mid) => { const n = w.sent.length; textOf(mid, GOLD)(w, id); return w.sent.length > n; };
  broken("A", "a1"); w.minutes(20); broken("B", "b1"); assert.deepEqual([answered("A", "a2"), answered("B", "b2"), answered("C", "c1")], [false, false, true]); w.minutes(11); assert.deepEqual([answered("A", "a3"), answered("B", "b3")], [true, false]); w.minutes(20); assert.equal(answered("B", "b4"), true);
  const v = shipped(null); v.fail.module = 904; textOf("g1", GOLD)(v); v.fail = {}; textOf("g2", GOLD)(v); assert.equal(v.sent.length, 2, "only the wiping of the note had failed: the customer is served");
});
locked("RC.J more photos than an item can hold: staff are told, in one message or one by one", () => {
  for (const send of [(w) => w.photo("A", 5), (w) => { for (const m of ["p1", "p2", "p3", "p4"]) photoOf(m)(w); }, (w) => { w.photo("A", 2); w.photo("A", 2); }]) { const w = shipped(seen("gold", "750")); send(w); assert.equal(w.staff.length, 1); assert.match(w.staff[0], /เกิน 3 รูป/); assert.match(w.staff[0], /PSID: A\n/); assert.ok(w.state("A").photo_url_3); w.text("A", "10 กรัม"); assert.equal(w.visionCalls.length, 1); }
  const w = shipped(null); w.photo("A"); w.photo("A", 2); assert.equal(w.staff.length, 0); assert.ok(w.state("A").photo_url_2 && w.state("A").photo_url_3, "both photos of the second message are kept");
});
