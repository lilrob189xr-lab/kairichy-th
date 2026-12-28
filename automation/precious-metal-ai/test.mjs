// Offline tests: node test.mjs   (no network, no credits, prices below are made up for tests)
import test from "node:test";
import assert from "node:assert/strict";
import { World } from "./simulate.mjs";
import { FRACTION, value } from "./pricing.mjs";

const NOW = new Date("2026-12-28T04:00:00Z");
const PURE = { gold: 1000, silver: 10, platinum: 500, white_gold: 1000 };
const price = (metal, grade, over = {}) => ({ metal_type: metal, purity_grade: String(grade), purity_fraction: FRACTION[grade], pure_price_per_gram: PURE[metal], buy_price_per_gram: PURE[metal] * FRACTION[grade] * 0.9, currency: "THB", price_source: "TEST PRICE", updated_at: NOW, active: true, ...over });
const PRICES = Object.fromEntries([["gold", 965], ["gold", 750], ["silver", 925], ["silver", 999], ["platinum", 950], ["white_gold", 750]].map(([m, g]) => [`${m}:${g}`, price(m, g)]));
const seen = (metal_type, visible_stamp, over = {}) => ({ object_type: "ring", visible_material: "metal", metal_type, visible_stamp, possible_purity: "unknown", purity_verified: false, visual_condition: "clear", confidence: "high", observations: [], uncertainties: [], ...over });
const AUTO = "AUTO_APPRAISAL_MODE", PILOT = "PILOT_MODE";
const world = (vision, opt = {}) => Object.assign(new World({ mode: AUTO, prices: PRICES, ...opt }), { vision });
const quoted = (w, id = "A") => w.sent.filter((m) => m.to === id && /\d บาท/.test(m.text));
const noPrice = (w) => assert.equal(quoted(w).length, 0, "customer must not see a price");
const ask = (w, text = "10 กรัม") => { w.photo("A"); w.text("A", text); return w; };

// ---- the owner's required cases, in AUTO mode where a price may be sent
for (const [name, metal, stamp, grade] of [["Gold 96.5%", "gold", "96.5", 965], ["Gold 18K", "gold", "18K", 750], ["Silver 925", "silver", "925", 925], ["Silver 999", "silver", "999", 999], ["Platinum 950", "platinum", "PT950", 950], ["White Gold 18K", "white_gold", "750", 750]]) {
  test(`${name}: calculated from weight and price table`, () => {
    const w = ask(world(seen(metal, stamp)));
    const p = PRICES[`${metal}:${grade}`];
    const want = value({ grams: 10, purityFraction: p.purity_fraction, purePerGram: p.pure_price_per_gram, buyPerGram: p.buy_price_per_gram });
    const [h] = w.history();
    assert.equal(h.estimated_value, want.estimate); assert.equal(h.metal_value, want.metalValue);
    assert.equal(h.purity_verified, false); assert.equal(h.delivery, "auto");
    assert.equal(quoted(w).length, 1);
    assert.match(quoted(w)[0].text, /ยังไม่ยืนยันความบริสุทธิ์/); assert.match(quoted(w)[0].text, /ไม่ใช่ใบเสนอราคา/);
    assert.equal(w.state("A").status, "done");
  });
}

test("Gold without stamp: asks, then goes to staff because purity is only the customer's word", () => {
  const w = ask(world(seen("gold", "")));
  assert.equal(w.state("A").status, "waiting_purity"); assert.equal(w.history().length, 0);
  w.text("A", "ทอง 96.5%");
  assert.equal(w.visionCalls.length, 1, "vision is not called again");
  const [h] = w.history();
  assert.equal(h.purity_source, "customer"); assert.equal(h.purity_grade, "965"); assert.equal(h.delivery, "staff_review"); noPrice(w);
});
test("no stamp and customer does not know: no price anywhere", () => {
  const w = ask(world(seen("unknown", ""))); w.text("A", "ไม่ทราบ");
  const [h] = w.history();
  assert.equal(h.valuation_status, "insufficient_data"); assert.equal(h.estimated_value, undefined);
  assert.match(w.staff.at(-1), /Insufficient Data - ไม่ทราบชนิดโลหะ/); assert.match(w.staff.at(-1), /ราคาประเมินเบื้องต้น \(บาท\): ไม่แสดง/); noPrice(w);
});
test("missing weight: no AI call until weight is known; second bad answer goes to staff", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.text("A", "ทอง 18K ค่ะ");
  assert.equal(w.visionCalls.length, 0); assert.match(w.sent.at(-1).text, /รบกวนแจ้งน้ำหนักเป็นตัวเลข/);
  w.text("A", "สวยไหม");
  assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); assert.equal(w.visionCalls.length, 0); noPrice(w);
});
test("invalid weights are refused, valid forms are read", () => {
  for (const t of ["0 กรัม", "-5 กรัม", "2000 กรัม", "1 บาท", "abc", "1.2.3 กรัม", "96.5", "5,25 กรัม", "."]) {
    const w = world(seen("gold", "18K")); w.photo("A"); w.text("A", t);
    assert.equal(w.visionCalls.length, 0, t); assert.equal(w.state("A").status, "waiting_weight", t);
  }
  for (const [t, g] of [["5.25", 5.25], ["หนัก 5.25 กรัม ทอง 18K", 5.25], ["5.25g", 5.25], ["5.25 grams", 5.25], ["ทอง 18K 5.25 กรัม", 5.25], ["925 กรัม", 925]]) {
    const w = ask(world(seen("gold", "18K")), t); assert.equal(w.history()[0]?.weight_grams, g, t);
  }
});
test("image failures and doubts never produce a price", () => {
  for (const [over, reason] of [[{ visual_condition: "blurry" }, "ภาพไม่ชัด"], [{ uncertainties: ["multiple_items"] }, "มีหลายชิ้นในภาพ"], [{ uncertainties: ["possible_plating"] }, "อาจเป็นงานชุบ"], [{ uncertainties: ["non_metal_parts"] }, "มีหิน"], [{ confidence: "low" }, "ความมั่นใจ"]]) {
    const w = ask(world(seen("gold", "18K", over))); const [h] = w.history();
    assert.match(h.status_reason, new RegExp(reason)); assert.equal(h.estimated_value, undefined); assert.equal(w.staff.length, 1); noPrice(w);
  }
});
test("medium confidence is good enough for staff, not for an automatic price", () => {
  const w = ask(world(seen("gold", "18K", { confidence: "medium" })));
  assert.equal(w.history()[0].valuation_status, "preliminary"); assert.equal(w.history()[0].delivery, "staff_review"); noPrice(w);
});
test("customer statement that contradicts the stamp: no price", () => {
  const w = ask(world(seen("gold", "18K")), "10 กรัม ทอง 96.5%");
  assert.match(w.history()[0].status_reason, /ไม่ตรงกับตราประทับ/); noPrice(w);
});
test("customer mentions plating, stones or fakes: never an automatic price", () => {
  for (const t of ["10 กรัม ชุบทอง 18K", "10 กรัม มีเพชร", "10 กรัม ทองปลอม", "10 กรัม ฝังพลอย"]) { const w = ask(world(seen("gold", "18K")), t); assert.match(w.history()[0].status_reason, /ลูกค้าแจ้งว่า/, t); noPrice(w); }
});
test("two weights in one message: asks again instead of picking one", () => {
  const w = ask(world(seen("gold", "18K")), "วงแรก 10 กรัม วงสอง 5 กรัม"); assert.equal(w.visionCalls.length, 0); assert.equal(w.state("A").status, "waiting_weight");
});
test("price table problems: missing, stale, future, inactive, foreign, no source, absurd", () => {
  for (const p of [null, { updated_at: new Date("2026-12-26T00:00:00Z") }, { updated_at: new Date("2026-12-29T00:00:00Z") }, { active: false }, { currency: "USD" }, { price_source: "" }, { buy_price_per_gram: 751 }, { pure_price_per_gram: 0 }, { purity_fraction: 75 }]) {
    const w = ask(world(seen("gold", "18K"), { prices: p ? { "gold:750": price("gold", 750, p) } : {} }));
    assert.equal(w.history()[0].valuation_status, "insufficient_data", JSON.stringify(p)); assert.equal(w.history()[0].estimated_value, undefined); noPrice(w);
  }
});
test("invalid purity stamp is not guessed (18KGP, 1000, GOLD)", () => {
  for (const s of ["18KGP", "1000", "GOLD"]) { const w = ask(world(seen("gold", s))); assert.equal(w.state("A").status, "waiting_purity", s); noPrice(w); }
  const w = ask(world(seen("gold", "925"))); assert.match(w.history()[0].status_reason, /ไม่มีราคา/); noPrice(w); // gold + silver stamp
});

// ---- feature flag
test("PILOT_MODE: staff get the price, the customer does not", () => {
  const w = ask(world(seen("gold", "18K"), { mode: PILOT }));
  assert.match(w.staff[0], /ราคาประเมินเบื้องต้น \(บาท\): 6,750\.00/); assert.match(w.staff[0], /ยังไม่ยืนยัน/);
  assert.match(w.sent.at(-1).text, /ทีมงานกำลังตรวจสอบ/); noPrice(w); assert.equal(w.state("A").status, "staff_review");
});
test("flag missing or misspelled behaves as PILOT", () => {
  for (const mode of [undefined, "", "auto", "AUTO", "AUTO_APPRAISAL_MODE "]) { const w = ask(world(seen("gold", "18K"), { mode })); assert.equal(w.history()[0].delivery, "staff_review", String(mode)); noPrice(w); }
});
test("switching the flag changes behaviour with the same scenario", () => {
  const w = ask(world(seen("gold", "18K"), { mode: PILOT })); noPrice(w);
  w.db.__DS_CONFIG__.get("precious_ai").mode = AUTO; ask(w); assert.equal(quoted(w).length, 1);
  w.db.__DS_CONFIG__.get("precious_ai").mode = PILOT; ask(w); assert.equal(quoted(w).length, 1);
});
test("AUTO price cap: above the cap goes to staff, cap 0 or missing disables auto", () => {
  for (const [cap, n] of [[6750, 1], [6749, 0], [0, 0], [undefined, 0]]) assert.equal(quoted(ask(world(seen("gold", "18K"), { cap: cap ?? null }))).length, n, String(cap));
});

// ---- conversation
test("two customers at once stay separate", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.photo("B"); w.text("B", "2 กรัม"); w.text("A", "10 กรัม");
  assert.deepEqual(w.history().map((h) => [h.psid, h.weight_grams]), [["B", 2], ["A", 10]]);
  assert.match(quoted(w, "A")[0].text, /6,750\.00/); assert.match(quoted(w, "B")[0].text, /1,350\.00/);
});
test("duplicate delivery of the same message is ignored", () => {
  const w = world(seen("gold", "18K")); w.photo("A", 1, { mid: "p" }); w.photo("A", 1, { mid: "p" });
  assert.equal(w.sent.length, 1); assert.equal(w.state("A").photo_url_2, undefined);
  w.text("A", "10 กรัม", { mid: "t" }); w.text("A", "10 กรัม", { mid: "t" });
  assert.equal(w.visionCalls.length, 1); assert.equal(w.history().length, 1);
});
test("session expires after 30 minutes", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.minutes(31); w.text("A", "10 กรัม");
  assert.match(w.sent.at(-1).text, /หมดเวลา/); assert.equal(w.visionCalls.length, 0);
});
test("staff reply pauses the bot for 30 minutes; the bot's own echo does not", () => {
  const w = world(seen("gold", "18K")); w.photo("A");
  w.text("A", "x", { is_echo: true, app_id: 123 }); assert.equal(w.state("A").status, "waiting_weight");
  w.text("A", "สวัสดีค่ะ", { is_echo: true }); w.text("A", "10 กรัม"); w.photo("A"); assert.equal(w.sent.length, 1);
  w.minutes(31); w.photo("A"); assert.equal(w.sent.length, 2);
});
test("up to 3 photos of one item reach the AI; chat text never does", () => {
  const w = world(seen("gold", "18K")); w.photo("A"); w.photo("A"); w.photo("A"); w.photo("A"); w.text("A", "10 กรัม โทร 0812345678");
  const [b] = w.visionCalls; assert.equal(b.messages[1].content.length, 3); assert.ok(b.messages[1].content.every((c) => /^https:/.test(c.image_url.url)));
  assert.ok(!JSON.stringify(b).includes("0812345678")); assert.equal(b.provider.data_collection, "deny"); assert.equal(b.response_format.json_schema.strict, true);
});
test("customer asks for a person", () => { const w = ask(world(null), "ขอคุยกับแอดมินค่ะ"); assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); });
test("daily quota: 5 items, then one hand-over, then quiet, then reset", () => {
  const w = world(seen("gold", "18K")); for (let i = 0; i < 5; i++) ask(w);
  const sent = w.sent.length, staff = w.staff.length;
  w.photo("A"); assert.equal(w.staff.length, staff + 1); assert.equal(w.sent.length, sent + 1);
  w.photo("A"); assert.equal(w.sent.length, sent + 1);
  w.minutes(1500); w.photo("A"); assert.equal(w.state("A").status, "waiting_weight");
});
test("ignored: plain chat, stickers, other pages", () => {
  const w = world(null); w.text("A", "ราคาทองวันนี้"); w.photo("A", 1, { attachments: [{ type: "image", payload: { url: "https://x", sticker_id: 369 } }] }); w.event("A", { text: "hi" }, "OTHER");
  assert.equal(w.sent.length + w.staff.length, 0);
});

// ---- failures
test("AI failure or unreadable AI answer: hand over, no price, customer informed", () => {
  for (const [vision, fail] of [[null, { vision: true }], ["not json", {}]]) { const w = ask(world(vision, { fail })); assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); assert.match(w.sent.at(-1).text, /ทีมงาน/); noPrice(w); }
});
test("Telegram failure: customer is still answered", () => { const w = ask(world(seen("gold", "18K"), { mode: PILOT, fail: { telegram: true, profile: true } })); assert.match(w.sent.at(-1).text, /ทีมงาน/); assert.equal(w.history().length, 1); });
test("Messenger send failure: staff are told to answer", () => { const w = world(null, { fail: { send: true } }); w.photo("A"); assert.match(w.staff[0], /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); });
test("webhook verification needs the right token", () => {
  const w = world(null); const q = (t) => w.post({ "hub.mode": "subscribe", "hub.challenge": "42", "hub.verify_token": t }).response;
  assert.equal(q("__VERIFY_TOKEN__").body, "42"); assert.equal(q("wrong"), undefined);
});
test("scenario ships inactive, without secrets or live ids", () => {
  const w = new World(); assert.equal(w.scenario.autoActivate, false);
  assert.doesNotMatch(JSON.stringify(w.scenario), /EAA[A-Za-z0-9]{20}|sk-or-|\d{8,10}:[\w-]{30}|Bearer|kairichy_conv_state|304318|14115702|14122862|acid|หลอมต่อหน้า|รับจำนำ/);
});
test("operations per item (module runs counted offline)", (t) => {
  const count = (w, texts) => { let n = 0; w.photo("A"); n += w.ops; for (const x of texts) { w.text("A", x); n += w.ops; } return n; };
  const r = { auto: count(world(seen("gold", "18K")), ["10 กรัม"]), pilot: count(world(seen("gold", "18K"), { mode: PILOT }), ["10 กรัม"]), pilotAskPurity: count(world(seen("gold", ""), { mode: PILOT }), ["10 กรัม", "ทอง 18K"]) };
  const w = world(null); w.text("A", "hi"); r.unrelated = w.ops; w.text("A", "x", { is_echo: true, app_id: 1 }); r.botEcho = w.ops;
  t.diagnostic(JSON.stringify(r)); assert.ok(r.auto <= 20 && r.pilot <= 22 && r.unrelated <= 2 && r.botEcho === 1);
});
