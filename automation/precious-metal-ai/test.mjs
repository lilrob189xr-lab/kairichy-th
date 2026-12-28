// Offline tests: node test.mjs   (no network, no credits, prices below are made up for tests)
import test from "node:test";
import assert from "node:assert/strict";
import { World, SECRETS } from "./simulate.mjs";
import { install } from "./install.mjs";
import { FRACTION, value } from "./pricing.mjs";

const NOW = new Date("2026-12-28T04:00:00Z");
const PURE = { gold: 1000, silver: 10, platinum: 500, white_gold: 1000 };
const price = (metal, grade, over = {}) => ({ metal_type: metal, purity_grade: String(grade), purity_fraction: FRACTION[grade], pure_price_per_gram: PURE[metal], buy_price_per_gram: PURE[metal] * FRACTION[grade] * 0.9, currency: "THB", price_source: "TEST PRICE", approved_by: "owner", updated_at: NOW, active: true, ...over });
const PRICES = Object.fromEntries([["gold", 965], ["gold", 750], ["silver", 925], ["silver", 999], ["platinum", 950], ["white_gold", 750]].map(([m, g]) => [`${m}:${g}`, price(m, g)]));
const seen = (metal_type, visible_stamp, over = {}) => ({ object_type: "ring", visual_material: "metal", metal_type, visible_stamp, purity_grade: "unknown", purity_verified: false, visual_condition: "clear", confidence: "high", uncertainties: [], recommended_next_step: "", ...over });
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
    assert.equal(h.purity_verified, false); assert.equal(h.purity_status, "UNCONFIRMED"); assert.match(quoted(w)[0].text, /UNCONFIRMED/); assert.equal(h.delivery, "auto");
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
  for (const [t, g] of [["5.25", 5.25], ["หนัก 5.25 กรัม ทอง 18K", 5.25], ["5.25g", 5.25], ["5.25 grams", 5.25], ["ทอง 18K 5.25 กรัม", 5.25], ["925 กรัม", 925], ["หนัก5.25กรัม", 5.25], ["750 กรัม ทอง", 750]]) {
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
  for (const t of ["ทอง 96.5% 10 กรัม", "เงินแท้ 10 กรัม"]) assert.match(ask(world(seen("gold", "18K")), t).history()[0].status_reason, /ไม่ตรงกับตราประทับ/, t);
  assert.equal(quoted(ask(world(seen("silver", "S925")), "750 กรัม เงินแท้")).length, 1, "a weight is not a stamp");
});
test("customer mentions plating, stones or fakes: never an automatic price", () => {
  for (const t of ["10 กรัม ชุบทอง 18K", "10 กรัม มีเพชร", "10 กรัม ทองปลอม", "10 กรัม ฝังพลอย"]) { const w = ask(world(seen("gold", "18K")), t); assert.match(w.history()[0].status_reason, /ลูกค้าแจ้งว่า/, t); noPrice(w); }
});
test("two weights in one message: asks again instead of picking one", () => {
  const w = ask(world(seen("gold", "18K")), "วงแรก 10 กรัม วงสอง 5 กรัม"); assert.equal(w.visionCalls.length, 0); assert.equal(w.state("A").status, "waiting_weight");
});
test("price table problems: missing, stale, future, inactive, foreign, no source, not approved by the shop, absurd", () => {
  for (const p of [null, { updated_at: new Date("2026-12-26T00:00:00Z") }, { updated_at: new Date("2026-12-29T00:00:00Z") }, { active: false }, { currency: "USD" }, { price_source: "" }, { approved_by: "" }, { approved_by: undefined }, { buy_price_per_gram: 751 }, { pure_price_per_gram: 0 }, { purity_fraction: 75 }]) {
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
  assert.match(w.sent.at(-1).text, /ทีมงานกำลังตรวจสอบ/); noPrice(w); assert.equal(w.state("A").status, "awaiting_approval");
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

// ---- staff approval in PILOT_MODE
const pilot = (opt) => ask(world(seen("gold", "18K"), { mode: PILOT, ...opt }));
test("PILOT: one button press sends the approved price once and records who approved", () => {
  const w = pilot(); noPrice(w); assert.equal(w.buttons.length, 1);
  w.minutes(5); w.press();
  assert.equal(quoted(w).length, 1); assert.match(quoted(w)[0].text, /6,750\.00 บาท/); assert.match(quoted(w)[0].text, /UNCONFIRMED/); assert.match(quoted(w)[0].text, /18K \(750\)/);
  const [h] = w.history(); assert.equal(h.delivery, "staff_approved"); assert.equal(h.approved_by, "777"); assert.equal(h.estimated_value, 6750); assert.equal(h.purity_status, "UNCONFIRMED");
  assert.equal(w.state("A").status, "done"); assert.equal(w.state("A").offer_text, undefined); assert.match(w.staff.at(-1), /ส่งราคาให้ลูกค้าแล้ว/);
  w.press(); assert.equal(quoted(w).length, 1, "second press sends nothing"); assert.match(w.staff.at(-1), /ไม่ได้ส่งราคา: รายการนี้ปิดแล้ว/);
});
test("approval is refused for a stranger, another chat or a missing secret", () => {
  for (const how of [{ secret: "wrong" }, { secret: null }, { secret: "" }, { chat: "OTHER" }]) { const w = pilot(), n = w.staff.length; w.press(undefined, how); noPrice(w); assert.equal(w.staff.length, n); assert.equal(w.state("A").status, "awaiting_approval"); }
  const w = pilot({ config: { telegram_webhook_secret: "" } }); w.press(undefined, { secret: "" }); noPrice(w);
});
test("a customer cannot approve through Messenger, by text or by an extra field", () => {
  const w = pilot(); w.text("A", w.buttons[0].callback_data);
  w.meta({ object: "page", entry: [], callback_query: { from: { id: 1 }, message: { chat: { id: "__STAFF_CHAT_ID__" } }, data: w.buttons[0].callback_data } });
  noPrice(w); assert.equal(w.state("A").status, "awaiting_approval");
});
test("approval re-checks time, price, newer item and staff takeover", () => {
  for (const [name, act, why] of [
    ["window over", (w) => w.minutes(121), /เกินเวลาอนุมัติ/],
    ["price expired", (w) => { w.db.__DS_PRICING__.set("gold:750", price("gold", 750, { updated_at: new Date("2026-12-26T00:00:00Z") })); }, /ราคาหมดอายุหรือถูกเปลี่ยน/],
    ["price changed", (w) => { w.db.__DS_PRICING__.set("gold:750", price("gold", 750, { buy_price_per_gram: 600 })); }, /ราคาหมดอายุหรือถูกเปลี่ยน/],
    ["approval withdrawn", (w) => { w.db.__DS_PRICING__.set("gold:750", price("gold", 750, { approved_by: "" })); }, /ราคาหมดอายุหรือถูกเปลี่ยน/],
    ["price switched off", (w) => { w.db.__DS_PRICING__.set("gold:750", price("gold", 750, { active: false })); }, /ราคาหมดอายุหรือถูกเปลี่ยน/],
    ["price deleted", (w) => { w.db.__DS_PRICING__.delete("gold:750"); }, /ราคาหมดอายุหรือถูกเปลี่ยน/],
    ["new photo", (w) => { w.photo("A"); }, /รายการนี้ปิดแล้ว/],
    ["staff answered", (w) => { w.text("A", "สวัสดีค่ะ", { is_echo: true }); }, /รายการนี้ปิดแล้ว/],
  ]) { const w = pilot(); act(w); w.press(w.buttons[0]); assert.equal(quoted(w).length, 0, name); assert.match(w.staff.at(-1), why, name); }
  const w = pilot(); ask(w, "20 กรัม"); w.press(w.buttons[0]); assert.equal(quoted(w).length, 0, "old button, new item"); w.press(w.buttons[1]); assert.match(quoted(w)[0].text, /13,500\.00/);
});
test("no price means no approve button", () => { const w = ask(world(seen("gold", "18K", { visual_condition: "blurry" }), { mode: PILOT })); assert.equal(w.buttons.length, 0); assert.equal(w.state("A").status, "staff_review"); assert.match(w.staff[0], /ไม่มีราคาให้อนุมัติ/); });
test("customer's own purity can be priced by staff, still UNCONFIRMED", () => {
  const w = ask(world(seen("gold", ""), { mode: PILOT })); w.text("A", "ทอง 96.5%"); noPrice(w); w.press();
  assert.match(quoted(w)[0].text, /UNCONFIRMED \(ยังไม่ยืนยันความบริสุทธิ์ อ้างอิงจากลูกค้าแจ้ง\)/); assert.match(quoted(w)[0].text, /ทอง 96\.5%/);
});
test("mock prices are marked in the staff report and in the customer's text", () => {
  const w = pilot({ prices: { "gold:750": price("gold", 750, { price_source: "MOCK" }) } }); assert.match(w.staff[0], /ราคาทดสอบ ไม่ใช่ราคาจริง/); w.press(); assert.match(quoted(w)[0].text, /^\[ทดสอบ ไม่ใช่ราคาจริง\]/);
});
test("Messenger down at approval: item is closed and staff are told to answer", () => {
  const w = pilot(); w.fail.send = true; w.press(); assert.match(w.staff.at(-1), /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); assert.equal(w.history()[0].delivery, "staff_review");
  w.fail.send = false; w.press(); noPrice(w);
});

// ---- signed webhook
test("Meta signature: missing, wrong key, changed body or empty secret are all ignored", () => {
  const go = (how, opt) => { const w = world(null, opt); w.event("A", { attachments: [{ type: "image", payload: { url: "https://x/1.jpg" } }], text: "ทอง" }, undefined, how); return [w.sent.length, w.ops]; };
  assert.equal(go({})[0], 1, "genuine event, Thai text escaped by Meta");
  for (const how of [{ signature: null }, { signature: "" }, { signature: "sha256=" }, { secret: "someone-else" }, { tamper: (x) => x.replace("1.jpg", "2.jpg") }]) assert.deepEqual(go(how), [0, 2], JSON.stringify(how));
  for (const meta_app_secret of ["", undefined, "short"]) assert.equal(go({ secret: meta_app_secret || "" }, { config: { meta_app_secret } })[0], 0, "no secret configured");
  assert.equal(go({}, { config: null })[0], 0, "config unreadable");
});
test("verify token does not let an unsigned message in", () => {
  const w = world(null); w.event("A", { attachments: [{ type: "image", payload: { url: "https://x/1.jpg" } }] }, undefined, { signature: null, query: { "hub.challenge": "42", "hub.verify_token": "__VERIFY_TOKEN__" } });
  assert.equal(w.sent.length, 0); assert.equal(w.response, undefined);
});
test("secrets never reach staff, customers, the AI or history", () => {
  const w = pilot(); w.press(); const all = JSON.stringify([w.staff, w.sent, w.visionCalls, w.history(), w.state("A")]);
  for (const s of Object.values(SECRETS)) assert.ok(!all.includes(s));
});

// ---- questions about selling gold
test("gold questions get the fixed answer without AI and without an estimate", () => {
  for (const [q, a] of [["รับซื้อทองไหมคะ", /รับซื้อทองคำทุกเปอร์เซ็นต์/], ["ทอง 18K รับซื้อไหม", /ทุกเปอร์เซ็นต์/], ["ทองวันนี้ราคาเท่าไหร่", /ขึ้นกับชนิดทอง/], ["ขายทองได้ที่ไหน", /ทั้งสองสาขา/], ["ตรวจทองด้วย x-ray ฟรีไหม", /3 ชิ้นแรก/]]) {
    const w = world(null); w.text("A", q); assert.equal(w.sent.length, 1, q); assert.match(w.sent[0].text, a, q); assert.equal(w.visionCalls.length + w.staff.length, 0);
  }
});
test("other topics are left to staff", () => {
  for (const q of ["รับฝากขายทองไหม", "หลอมทองที่ไหน", "เทิร์นทองได้ไหม", "รับซื้อนาฬิกาเรือนทองไหม", "จำนำทองได้ไหม", "รับซื้อทองคำขาวไหม", "รับซื้อทองเหลืองไหม", "รับซื้อทองชุบไหม", "สวัสดีค่ะ"]) { const w = world(null); w.text("A", q); assert.equal(w.sent.length, 0, q); }
});
test("no automatic answer while staff handle the customer", () => {
  const w = pilot(), n = w.sent.length; w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n, "waiting for approval");
  w.text("A", "สวัสดีค่ะ", { is_echo: true }); w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n, "staff replied");
  w.minutes(31); w.text("A", "รับซื้อทองไหม"); assert.equal(w.sent.length, n + 1);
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
  const w = world(null); w.text("A", "สวัสดีค่ะ"); w.photo("A", 1, { attachments: [{ type: "image", payload: { url: "https://x", sticker_id: 369 } }] }); w.event("A", { text: "hi" }, "OTHER");
  assert.equal(w.sent.length + w.staff.length, 0);
});

// ---- failures
test("AI failure or unreadable AI answer: hand over, no price, customer informed", () => {
  for (const [vision, fail] of [[null, { vision: true }], ["not json", {}]]) { const w = ask(world(vision, { fail })); assert.equal(w.state("A").status, "handover"); assert.equal(w.staff.length, 1); assert.match(w.sent.at(-1).text, /ทีมงาน/); noPrice(w); }
});
test("Telegram failure: customer is still answered", () => { const w = ask(world(seen("gold", "18K"), { mode: PILOT, fail: { telegram: true } })); assert.match(w.sent.at(-1).text, /ทีมงาน/); assert.equal(w.history().length, 1); });
test("Messenger send failure: staff are told to answer", () => { const w = world(null, { fail: { send: true } }); w.photo("A"); assert.match(w.staff[0], /ส่งข้อความถึงลูกค้าไม่สำเร็จ/); });
test("finished items keep no photo links", () => {
  for (const w of [ask(world(seen("gold", "18K"))), ask(world(seen("gold", "18K"), { mode: PILOT })), ask(world(null, { fail: { vision: true } }))]) assert.ok(!JSON.stringify([w.state("A"), w.history()]).includes("cdn.test"));
});
test("installed copy: generated record keys, missing connections left out", () => {
  const ids = { __DS_STATE__: 1, __DS_CONFIG__: 2, __DS_PRICING__: 3, __DS_HISTORY__: 4 };
  const values = { ...ids, __TEAM_ID__: 9, __PAGE_ID__: "__PAGE_ID__", __VERIFY_TOKEN__: "v", __GRAPH_VERSION__: "v1.0", __PAGE_INBOX_APP_ID__: "5", __STAFF_CHAT_ID__: "chat", __PAGE_TOKEN_HTTP_CONNECTION_ID__: null, __OPENROUTER_CONNECTION_ID__: null, __STAFF_TELEGRAM_CONNECTION_ID__: null };
  const scenario = install(new World().scenario, { values, configKey: "k0", priceKeys: { "gold:750": "k1", "silver:925": "k2" } });
  assert.doesNotMatch(JSON.stringify(scenario), /__IMTCONN__|apiKeyAccount":|__DS_/);
  const go = (metal, stamp, mode) => ask(world(seen(metal, stamp), { mode, scenario, stores: ids, configKey: "k0", prices: { k1: price("gold", 750), k2: price("silver", 925) } }));
  assert.match(go("gold", "18K", PILOT).staff[0], /6,750\.00/); assert.equal(quoted(go("silver", "925", AUTO)).length, 1);
  const approved = go("gold", "18K", PILOT); approved.press(undefined, { chat: "chat" }); assert.equal(quoted(approved).length, 1);
  assert.match(go("gold", "965", PILOT).history()[0].status_reason, /ไม่มีราคา/);
});
test("webhook verification needs the right token", () => {
  const w = world(null); const q = (t) => w.handshake({ "hub.mode": "subscribe", "hub.challenge": "42", "hub.verify_token": t }).response;
  assert.equal(q("__VERIFY_TOKEN__").body, "42"); assert.equal(q("wrong"), undefined);
});
test("scenario ships inactive, without secrets or live ids", () => {
  const w = new World(); assert.equal(w.scenario.autoActivate, false);
  assert.doesNotMatch(JSON.stringify(w.scenario), /EAA[A-Za-z0-9]{20}|sk-or-|\d{8,10}:[\w-]{30}|Bearer|kairichy_conv_state|acid|หลอมต่อหน้า|รับจำนำ/);
  // the committed file may name no real data store or connection at all, only placeholders
  for (const m of w.scenario.modules) for (const k of ["datastore", "__IMTCONN__", "apiKeyAccount"]) {
    const v = m.config?.parameters?.[k];
    if (v !== undefined) assert.match(String(v), /^__[A-Z_]+__$/, `module ${m.id} ${k}`);
  }
});
test("operations per item (module runs counted offline)", (t) => {
  let max = 0;
  const count = (w, texts) => { const n = []; w.photo("A"); n.push(w.ops); for (const x of texts) { w.text("A", x); n.push(w.ops); } max = Math.max(max, ...n); return n.reduce((a, b) => a + b); };
  const r = { auto: count(world(seen("gold", "18K")), ["10 กรัม"]), pilot: count(world(seen("gold", "18K"), { mode: PILOT }), ["10 กรัม"]), pilotAskPurity: count(world(seen("gold", ""), { mode: PILOT }), ["10 กรัม", "ทอง 18K"]) };
  const w = world(null); w.text("A", "hi"); r.unrelated = w.ops; w.text("A", "รับซื้อทองไหม"); r.question = w.ops; w.text("A", "x", { is_echo: true, app_id: 1 }); r.botEcho = w.ops;
  const p = ask(world(seen("gold", "18K"), { mode: PILOT })); r.approve = p.press().ops; max = Math.max(max, r.approve);
  for (const fail of [{ vision: true }, { telegram: true }, { send: true }]) count(world(seen("gold", "18K"), { mode: PILOT, fail }), ["10 กรัม"]);
  t.diagnostic(JSON.stringify({ ...r, maxPerMessage: max })); assert.ok(r.auto <= 20 && r.pilot <= 22 && r.unrelated <= 4 && r.question <= 5 && r.approve <= 11 && r.botEcho === 1);
  assert.ok(max <= 15, `most expensive message: ${max}`);
});
