// Offline tests: node test.mjs   (no network, no credits, prices below are made up for tests)
import nodeTest from "node:test";
import assert from "node:assert/strict";
import { World, SECRETS } from "./simulate.mjs";
import { install } from "./install.mjs";
import { FRACTION, value } from "./pricing.mjs";
import { AUTO_APPRAISAL_MODE, PURITY_STATUS } from "./build.mjs";

const NOW = new Date("2026-12-28T04:00:00Z");
const PURE = { gold: 1000, silver: 10, platinum: 500, white_gold: 1000 };
const price = (metal, grade, over = {}) => ({ metal_type: metal, purity_grade: String(grade), purity_fraction: FRACTION[grade], pure_price_per_gram: PURE[metal], buy_price_per_gram: PURE[metal] * FRACTION[grade] * 0.9, currency: "THB", price_source: "TEST PRICE", approved_by: "owner", updated_at: NOW, active: true, ...over });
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
const RECORD = `gold|750|0.75|1000|675|THB|TEST PRICE|owner|${NOW.getTime() / 1000}`;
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
  assert.equal(w.staff[0], `KAI RICHY PRECIOUS METAL AI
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
  for (const m of mods) { const d = m.config?.mapper?.data; if (d && "purity_status" in d) assert.equal(d.purity_status, "{{6.purity_status}}", `module ${m.id}`); }
});

locked("T14 every path that can carry a price to a customer is closed by purity_status", () => {
  const mods = new World().scenario.modules, toCustomer = mods.filter((m) => /me\/messages/.test(m.config?.mapper?.url ?? ""));
  assert.equal(toCustomer.length, 14, "a new customer message must be reviewed here");
  const carries = toCustomer.filter((m) => /quote|offer_|estimate|metal_value|price|formatNumber/.test(m.config.mapper.jsonStringBodyContent)).map((m) => m.id);
  assert.deepEqual(carries, [50, 70, 278]);
  for (const id of [50, 70]) for (const all of mods.find((m) => m.id === id).filter.conditions) {
    assert.ok(all.some((c) => c.a === "{{6.purity_status}}" && c.o === "text:equal" && c.b === "CONFIRMED"), `module ${id}`);
    assert.ok(all.some((c) => c.a === "{{6.auto_enabled}}" && c.o === "text:equal" && c.b === "true"), `module ${id}`);
  }
  assert.equal(mods.find((m) => m.id === 278).follows, 276); // 276 is the only way in; its gate is tried in T09 and T15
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
  const w = pilot(); w.fail.send = true; w.press(); assert.match(w.staff.at(-1), /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); assert.equal(w.history()[0].delivery, "staff_review");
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
  const values = { ...ids, __TEAM_ID__: 9, __PAGE_ID__: "__PAGE_ID__", __VERIFY_TOKEN__: "v", __GRAPH_VERSION__: "v1.0", __PAGE_INBOX_APP_ID__: "5", __STAFF_CHAT_ID__: "chat", __PAGE_TOKEN_HTTP_CONNECTION_ID__: null, __OPENROUTER_CONNECTION_ID__: null, __STAFF_TELEGRAM_CONNECTION_ID__: null };
  const scenario = install(group === "UNLOCKED" ? open(new World().scenario) : new World().scenario, { values, configKey: "k0", priceKeys: { "gold:750": "k1", "silver:925": "k2" } });
  assert.doesNotMatch(JSON.stringify(scenario), /__IMTCONN__|apiKeyAccount":|__DS_/);
  const go = (metal, stamp, mode) => ask(world(seen(metal, stamp), { mode, scenario, stores: ids, configKey: "k0", prices: { k1: price("gold", 750), k2: price("silver", 925) } }));
  if (group === "SHIPPED") { isReport(go("gold", "18K", PILOT)); isReport(go("silver", "925", AUTO)); return; }
  assert.match(go("gold", "18K", PILOT).staff[0], /ราคาเสนอซื้อจริง: 6,750\.00/); assert.equal(quoted(go("silver", "925", AUTO)).length, 1);
  const approved = go("gold", "18K", PILOT); approved.press(undefined, { chat: "chat" }); assert.equal(quoted(approved).length, 1);
  assert.match(go("gold", "965", PILOT).history()[0].status_reason, /ไม่มีราคา/);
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
  for (const fail of [{ vision: true }, { telegram: true }, { send: true }]) count(world(seen("gold", "18K"), { mode: PILOT, fail }), ["10 กรัม"]);
  t.diagnostic(JSON.stringify({ ...r, maxPerMessage: max })); assert.ok(r.auto <= (group === "SHIPPED" ? 22 : 20) && /* shipped: AUTO in the config still goes to staff */ r.pilot <= 22 && r.unrelated <= 4 && r.question <= 5 && r.approve <= 11 && r.botEcho === 1);
  assert.ok(max <= 15, `most expensive message: ${max}`);
});
