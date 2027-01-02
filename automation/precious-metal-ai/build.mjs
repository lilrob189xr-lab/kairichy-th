// Builds scenario.json: the arguments for Make's `scenario_create`
// (flat module list). Offline; it never talks to Make, Meta or OpenRouter.
//   node build.mjs          write scenario.json
//   node build.mjs --check  fail if scenario.json is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { FRACTION } from "./pricing.mjs";

const here = (f) => new URL(f, import.meta.url);
export const PROMPT_VERSION = "appraisal-v1";
// ---- safety locks. Both are written into module 6 and read by every price gate below.
// No module can change them: a photo, a stamp or the customer's word never confirms purity,
// and the "mode" field in the config store cannot switch automatic prices on by itself.
export const PURITY_STATUS = "UNCONFIRMED";
export const AUTO_APPRAISAL_MODE = false;
export const MODELS = ["anthropic/claude-haiku-5.5", "anthropic/claude-sonnet-5.6"]; // second = fallback at OpenRouter
const GRAPH = "https://graph.facebook.com/__GRAPH_VERSION__";
const MAX_PRICE_AGE_SEC = 86400;
const SESSION_SEC = 1800; // 30 minutes to answer
const HUMAN_PAUSE_SEC = 1800; // bot stays quiet after staff reply
// Make ends a run after 40 minutes at most (help.make.com, "Maximum scenario execution time"; this organization's licence says
// 40 too). So a run may close its own AI job for 40 minutes, and nobody else may touch that job for a minute longer.
const RUN_MAX_SEC = 2400, LEASE_SEC = RUN_MAX_SEC + 60;
const PENDING_SEC = 7200; // staff approval window; gold questions stay quiet meanwhile
const MAX_PER_DAY = 5; // new appraisals per customer per 24 h
const MAX_TOKENS = 2000;
// ---- AI budget. Ceilings approved by the owner: the config store may set lower limits, never higher ones,
// and a missing limit means no AI at all.
export const AI_CEILING = { ai_limit_day: 10, ai_limit_month: 100, ai_limit_month_thb: 300 };
// Published USD prices per million tokens [input, output], used to book what a request really cost. A model that is
// not named here is booked at the dearest rate; a request without a confirmed cost keeps its whole reservation.
// Read on OpenRouter's and Anthropic's price pages on 2026-12-28; both agree. Haiku costs [0.5, 2.5] above 100,000 prompt tokens.
export const AI_USD = { "claude-haiku-5.5": [0.1, 0.5], "claude-sonnet-5.6": [2, 10] };
export const THB_PER_USD = 39.1; // 34 baht (market rate, December 2026) + 15% for the 5.5% credit fee and exchange
// Sent with the request: OpenRouter refuses an endpoint that costs more (USD per million tokens) instead of using it.
export const AI_MAX_PRICE = { prompt: 2, completion: 10 };
// One item reserves the most a single request could cost: both models filled to their whole context window (1,000,000
// tokens) at their highest price. So spent + reserved never passes the ceiling, whatever the request turns out to cost.
export const AI_RESERVE_THB = 99;
// What the dearest honest request costs (3 full-size photos, every model tried once; workings in test.mjs). More = stop and check.
export const AI_EXPECTED_THB = 2.5;
// ---- how the scenario must run in Make. scenario_create cannot set these: they go in with scenario_patch
// (settings_set) and are written to run-settings.json. One run at a time, in order of arrival. "dlq" (store
// incomplete executions) stays off: together with sequential it would hold the whole queue behind one failed run.
// autoCommit ("Commit after each module"): without it a run that breaks off after the AI call also loses its reservation.
// These are reference values: neither scenario.json nor install.mjs carries them, so changing them here changes nothing in Make.
export const RUN_SETTINGS = { autoCommit: true, sequential: true, dlq: false, confidential: true };
// words that mark a price or a fee policy as made up. Matched anywhere in the text, so it errs on refusing.
export const FAKE_WORDS = ["mock", "test", "demo", "sample", "ทดสอบ", "สมมติ", "จำลอง", "ตัวอย่าง"];

const prompt = readFileSync(here("appraisal-prompt.v1.txt"), "utf8").trim();
const schema = JSON.parse(readFileSync(here("appraisal-schema.json"), "utf8"));

const NOW = `parseNumber(formatDate(now; "X"))`;
const secs = (d) => `parseNumber(formatDate(${d}; "X"))`;

// ---- one set of price rules, used twice: when the item is valued and again when staff press approve
const priceRules = (P, metal, grade) => {
  const num = (f) => zero(`${P}.${f}`);
  const age = `(${NOW} - ${secs(`ifempty(${P}.updated_at; addDays(now; -999))`)})`;
  const [fraction, pure, buy] = [num("purity_fraction"), num("pure_price_per_gram"), num("buy_price_per_gram")];
  const isMock = isFake(`${P}.price_source`);
  const stale = `(${age} > ${MAX_PRICE_AGE_SEC}) | (${age} < -300)`;
  const absurd = `(${fraction} <= 0) | (${fraction} > 1) | (${pure} <= 0) | (${buy} <= 0) | (${buy} > (${fraction} * ${pure}))`;
  const fractionOf = `switch(${grade}; ${Object.entries(FRACTION).map(([g, f]) => `"${g}"; ${f}`).join("; ")}; 0)`;
  return {
    num, isMock, stale, absurd,
    problems: [
      [`${empty(`${P}.metal_type`)} = ""`, "ไม่มีราคาสำหรับโลหะและความบริสุทธิ์นี้"],
      [`(${P}.metal_type != ${metal}) | (${empty(`${P}.purity_grade`)} != ${grade})`, "ข้อมูลในตารางราคาไม่ตรงกับโลหะหรือเกรดนี้"],
      [`ifempty(${P}.active; false) != true`, "ราคานี้ถูกปิดใช้งาน"],
      [`${empty(`${P}.currency`)} != "THB"`, "สกุลเงินของราคาไม่ใช่บาท"],
      [`${empty(`${P}.price_source`)} = ""`, "ราคาไม่มีแหล่งที่มา"],
      [isMock, "ราคาเป็นข้อมูลทดสอบ (MOCK) ห้ามใช้เสนอราคา"],
      [`${empty(`${P}.approved_by`)} = ""`, "ราคานี้ร้านยังไม่อนุมัติ"],
      [stale, "ราคาไม่เป็นปัจจุบัน (เกิน 24 ชั่วโมง หรือเป็นเวลาอนาคต)"],
      [absurd, "ข้อมูลราคาผิดปกติ"],
      [`${fraction} != ${fractionOf}`, "ค่าความบริสุทธิ์ในตารางราคาไม่ตรงกับเกรด"],
    ],
    // everything the offer was based on, as text: any later edit of the price record changes it
    record: ["metal_type", "purity_grade", "purity_fraction", "pure_price_per_gram", "buy_price_per_gram", "currency", "price_source", "approved_by"].map((f) => `{{${P}.${f}}}`).join("|") + `|${e(secs(`ifempty(${P}.updated_at; addDays(now; -999))`))}`,
  };
};
// ---- the shop's deductions, kept in the config record that every run reads anyway. Never assumed: no policy, no price.
const policyRules = (C) => {
  const [pct, thb] = [zero(`${C}.fee_percent`), zero(`${C}.fee_thb`)];
  return {
    pct, thb,
    problems: [
      [`(${empty(`${C}.fee_percent`)} = "") | (${empty(`${C}.fee_thb`)} = "")`, "ร้านยังไม่กำหนดนโยบายส่วนหัก (ถ้าไม่หักให้ระบุ 0)"],
      [`(${empty(`${C}.fee_source`)} = "") | (${empty(`${C}.fee_approved_by`)} = "") | (${isFake(`${C}.fee_source`)})`, "นโยบายส่วนหักไม่มีแหล่งที่มาหรือผู้อนุมัติ"],
      [`(${empty(`${C}.fee_updated_at`)} = "") | ((${NOW} - ${secs(`ifempty(${C}.fee_updated_at; now)`)}) < -300)`, "นโยบายส่วนหักไม่มีวันที่ หรือวันที่ไม่ถูกต้อง"],
      [`(${pct} < 0) | (${pct} >= 100) | (${thb} < 0)`, "ค่าส่วนหักผิดปกติ"],
    ],
    record: ["fee_percent", "fee_thb", "fee_source", "fee_approved_by"].map((f) => `{{${C}.${f}}}`).join("|"),
  };
};
const firstProblem = (list) => list.reduceRight((rest, [c, text]) => `if(${c}; "${text}"; ${rest})`, `""`);
const empty = (p) => `ifempty(${p}; "")`;
const zero = (p) => `ifempty(${p}; 0)`;
const isFake = (p) => `(${FAKE_WORDS.map((w) => `contains(lower(${empty(p)}); "${w}")`).join(" | ")})`;
const e = (x) => `{{${x}}}`;
// fills "@name" marks one by one; the values are numbers or fixed words
const fmt = (template, values) => Object.entries(values).reduce((acc, [k, v]) => `replace(${acc}; "@${k}"; ${v})`, `"${template}"`);
const cond = (a, o, b) => ({ a, o, b });
const is = (a, b) => cond(e(a), "text:equal", b);
const not = (a, b) => cond(e(a), "text:notequal", b);

// "}}" and "{{" are Make's expression marks: keep them out of literal JSON.
const spaced = (s) => { while (/\}\}|\{\{/.test(s)) s = s.replace(/\}\}/g, "} }").replace(/\{\{/g, "{ {"); return s; };

// ---- the sealed edition of an offer: everything an approval stands on, as one text. Its keyed hash is stored next to it.
export const SEAL_FIELDS = ["offer_id", "item_id", "request_id", "psid", "page_id", "metal", "grade", "purity_source", "purity_status", "weight_grams", "amount"];
const snapshot = (f, priceRecord, feeRecord, text) => ["v1", ...SEAL_FIELDS.map((k) => { if (!f[k]) throw new Error(`snapshot: ${k}`); return f[k]; }), priceRecord, feeRecord, text].join("|");
const seal = (x) => `sha256(${x}; "hex"; ${CONFIG}.approval_seal_secret)`;

// ---- authenticity: the webhook passes the raw JSON text (1.value) and the request headers.
// Module 263 reads the secrets, module 266 parses the text only after the check below.
const [CONFIG, EVENT] = [263, 266];
const header = (name) => empty(`first(map(1.__IMTHEADERS__; "value"; "name"; "${name}"))`);
const secretSet = (f) => cond(e(`length(${empty(`${CONFIG}.${f}`)})`), "number:greater", "31"); // an empty key would make a forgeable hash
const GENUINE = {
  meta: [secretSet("meta_app_secret"), is(header("x-hub-signature-256"), `sha256={{sha256(${empty("1.value")}; "hex"; ${CONFIG}.meta_app_secret)}}`)],
  telegram: [secretSet("telegram_webhook_secret"), is(header("x-telegram-bot-api-secret-token"), `{{${CONFIG}.telegram_webhook_secret}}`)],
};

// ---- Messenger event (first messaging entry, same paths as the shop's existing bot)
const ev = (path) => empty(`get(${EVENT}.entry; "1.messaging.1.${path}")`);
const PAGE = empty(`get(${EVENT}.entry; "1.id")`);
const MID = ev("message.mid");
const TEXT = ev("message.text");
// every messaging event of every entry, as one list. "first" is the one the flow below reads.
const EVENTS = `flatten(map(${EVENT}.entry; "messaging"))`;
// Make's split() drops empty pieces, so the "#" at each end keeps a word at the start or the end countable
const times = (text, word) => `(length(split("#" + ${text} + "#"; "${word}")) - 1)`;
const ECHO = `if(ifempty(get(${EVENT}.entry; "1.messaging.1.message.is_echo"); false) = true; "true"; "false")`;
const ECHO_APP = ev("message.app_id");
const PSID = `if(${ECHO} = "true"; ${ev("recipient.id")}; ${ev("sender.id")})`;
const SENDER = ev("sender.id");
const image = (n) => `if((${ev(`message.attachments.${n}.type`)} = "image") & (${ev(`message.attachments.${n}.payload.sticker_id`)} = ""); ${ev(`message.attachments.${n}.payload.url`)}; "")`;

// ---- vision request: only photo URLs are dynamic, no chat text is sent to the AI
const vision = (() => {
  if (/\{\{|\}\}/.test(prompt)) throw new Error("prompt must not contain double braces");
  const body = JSON.stringify({
    models: MODELS,
    max_tokens: MAX_TOKENS,
    usage: { include: true }, // the charged cost must come back with the answer
    provider: { data_collection: "deny", require_parameters: true, max_price: AI_MAX_PRICE },
    response_format: { type: "json_schema", json_schema: { name: "metal_photo", strict: true, schema } },
    messages: [
      { role: "system", content: prompt },
      { role: "user", content: [{ type: "image_url", image_url: { url: "@@IMAGES@@" } }] },
    ],
  });
  const more = (f) => `${e(`if(${empty(f)} = ""; ""; 6.img_mid)`)}${e(empty(f))}`;
  return spaced(body).replace("@@IMAGES@@", `{{3.photo_url}}${more("3.photo_url_2")}${more("3.photo_url_3")}`);
})();
const IMG_MID = `"} },{"type":"image_url","image_url":{"url":"`;

// ---- purity comes from the stamp through this fixed table, never from the AI's opinion
export const STAMP = {
  9999: ["9999"], 999: ["999", "AG999", "24K999"], 990: ["990"], 965: ["965", "G965"],
  916: ["916", "22K", "K22", "22KT"], 750: ["750", "18K", "K18", "18KT", "AU750"],
  585: ["585", "14K", "K14", "14KT", "AU585"], 375: ["375", "9K", "K9", "9KT"],
  925: ["925", "S925", "AG925", "STERLING"], 950: ["PT950", "950PT", "PLAT950"], 900: ["PT900", "900PT", "PLAT900"],
};
const stampGrade = (stamp) =>
  `switch(upper(replace(replace(replace(trim(${empty(stamp)}); " "; ""); "."; ""); "%"; "")); ${Object.entries(STAMP).flatMap(([g, s]) => s.map((x) => `"${x}"; "${g}"`)).join("; ")}; "")`;

// ---- what the customer typed (fixed rules, no AI)
const chain = (x, words, to = "") => words.reduce((acc, w) => `replace(${acc}; "${w}"; "${to}")`, x);
// true when x holds one of the words; x is written only once because it can be a long expression
const anyOf = (x, words) => `contains(${chain(x, words, "@@hit@@")}; "@@hit@@")`;
const firstMatch = (x, rules, other) => rules.reduceRight((rest, [words, out]) => `if(${anyOf(x, words)}; "${out}"; ${rest})`, `"${other}"`);
// "grams", "gram" and a trailing "g" all become กรัม ("#" marks the end of the text)
const T = `replace(${chain(`lower(trim(${TEXT})) + "#"`, ["grams", "gram", "g#"], "กรัม")}; "#"; "")`;
const compact = `replace(${T}; " "; "")`;
const noFiller = (x) => `trim(${chain(x, ["น้ำหนัก", "หนัก", "ประมาณ"])})`;
// the text before the first and after the last กรัม; T never holds a "#" of its own
const GRAM_PIECES = `split("#" + ${T} + "#"; "กรัม")`;
const [FIRST_PIECE, LAST_PIECE] = ["first", "last"].map((f) => `replace(${f}(${GRAM_PIECES}); "#"; "")`);
const weightToken = `if(contains(${T}; "กรัม"); last(split(${noFiller(FIRST_PIECE)}; " ")); ${noFiller(T)})`;
const digitsGone = chain(weightToken, [..."0123456789"]);
const PURITY_LIKE = ["9999", "99.99", "999", "99.9", "990", "99", "965", "96.5", "950", "925", "92.5", "916", "91.6", "900", "750", "585", "375"];
const isNumber = `(switch(${digitsGone}; ""; "yes"; "."; "yes"; "no") = "yes") & (switch(length(${weightToken}); ${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${n}; "yes"`).join("; ")}; "no") = "yes") & (${weightToken} != ".")`;
const bareIsPurity = `(contains(${T}; "กรัม") = false) & (switch(${weightToken}; ${PURITY_LIKE.map((p) => `"${p}"; "yes"`).join("; ")}; "no") = "yes")`;
const oneWeight = `(length(${GRAM_PIECES}) < 3)`;
// baht and salung are weights too: beside กรัม the grams are only part of the weight, so ask again. Only two things are
// money: the question "กี่บาท", and a whole number from 200 before บาท (200 baht of gold is about 3 kg, over the limit of
// 2000 g). Not money, so ask again: a stamp such as 965, a leading 0, and a comma without 3 digits after it (2,50).
const unitText = `replace(${chain(chain(chain(T, ["baht"], "บาท"), ["กี่ บาท", "กี่บาท"]), ["ราคา"], " ")}; "กรัม"; " กรัม ")`;
const BAHT_PIECES = `split("# " + ${unitText} + "#"; "บาท")`;
const isMoney = (i) => {
  const n = `last(split(trim(get(${BAHT_PIECES}; ${i})); " "))`; // what stands right before the i-th บาท
  return `((${chain(n, [..."0123456789,"])} = "") & (length(last(split(${n}; ","))) > 2) & (switch(substring(${n}; 0; 1); "0"; "no"; "1"; if(length(${n}) > 3; "yes"; "no"); "yes") = "yes") & (switch(${n}; ${PURITY_LIKE.map((p) => `"${p}"; "no"`).join("; ")}; "yes") = "yes"))`;
};
const otherUnit = `(contains(${T}; "สลึง") | (length(${BAHT_PIECES}) > 3) | ((length(${BAHT_PIECES}) > 1) & (${isMoney(1)} = false)) | ((length(${BAHT_PIECES}) = 3) & (${isMoney(2)} = false)))`;
const typedWeight = `parseNumber(if(${oneWeight} & (${otherUnit} = false) & (${isNumber}) & ((${bareIsPurity}) = false); ${weightToken}; "0"); ".")`;
// the message without its weight, so "925 กรัม" is never read as a 925 stamp
const BEFORE = `trim(${FIRST_PIECE})`;
const declaredText = `replace(replace(if(${empty("3.status")} = "waiting_purity"; ${T}; if(contains(${T}; "กรัม"); replace(${BEFORE}; last(split(${BEFORE}; " ")); "") + ${LAST_PIECE}; "")); " "; ""); "."; "")`;
const METAL_WORDS = [
  // "ทองคำขาว" means platinum to some customers and white gold to others: never guess
  [["ทองคำขาว"], ""], [["ทองขาว", "ไวท์โกลด์", "whitegold"], "white_gold"], [["แพลท", "แพลต", "platinum", "pt950", "pt900"], "platinum"],
  [["silver", "เงินแท้", "เครื่องเงิน", "แหวนเงิน", "สร้อยเงิน", "กำไลเงิน", "เงิน925", "เงิน999"], "silver"], [["ทอง", "gold"], "gold"],
];
const GRADE_WORDS = [[["9999"], "9999"], [["999"], "999"], [["965"], "965"], [["925"], "925"], [["750", "18k"], "750"], [["585", "14k"], "585"], [["916", "22k"], "916"], [["950"], "950"], [["900"], "900"], [["375", "9k"], "375"]];
const DOUBT_WORDS = ["ชุบ", "หุ้ม", "ปลอม", "ไม่แท้", "เพชร", "พลอย", "ฝัง", "หิน", "plated", "diamond"];
const HUMAN_WORDS = ["แอดมิน", "พนักงาน", "เจ้าหน้าที่", "ไม่ทราบ", "ไม่รู้", "ไม่มีเครื่องชั่ง", "admin", "human", "staff"];

// ---- general questions about selling gold: fixed answers, no AI, never a number of baht for an item
const GOLD_WORDS = ["ทอง", "18k", "14k", "9k", "22k", "24k"];
const OTHER_SERVICE = ["ฝากขาย", "จำนำ", "หลอม", "เทิร์น", "ซ่อม", "นาฬิกา", "rolex", "เพชร", "ทองคำขาว", "ทองแดง", "ทองเหลือง", "ชุบ", "ปลอม"]; // left to staff
const QUESTIONS = [
  [["xray", "x-ray", "x ray", "เอกซเรย์", "ตรวจทอง", "เช็กทอง", "เช็คทอง", "ตรวจเปอร์เซ็น"], "ฟรี 3 ชิ้นแรกต่อลูกค้า 1 คนค่ะ ชิ้นที่ 4 เป็นต้นไปชิ้นละ 100 บาท ให้บริการตรวจ X-Ray ทั้งสองสาขานะคะ"],
  [["สาขาไหน", "ที่ไหน", "ตรงไหน", "กี่โมง"], "รับซื้อทองทั้งสองสาขาค่ะ เซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 เปิด 10:00-20:00 น. และตลาดนาคา เปิด 09:00-19:30 น. เปิดทุกวันค่ะ"],
  [["ราคา", "เท่าไหร่", "เท่าไร", "กี่บาท", "ประเมิน"], "ราคารับซื้อขึ้นกับชนิดทอง เปอร์เซ็นต์ และน้ำหนักค่ะ ส่งรูปชิ้นงานให้เห็นตราประทับไว้ได้เลย ทางร้านจะช่วยประเมินราคาเบื้องต้นให้นะคะ ราคาจริงต้องตรวจชิ้นงานที่สาขาค่ะ"],
  [["รับซื้อ", "ขายได้", "ขายทอง", "อยากขาย", "สนใจขาย"], "รับซื้อค่ะ ทางร้านรับซื้อทองคำทุกเปอร์เซ็นต์ทั้งสองสาขาเลยค่ะ หากสะดวก ส่งรูปชิ้นงานไว้ได้เลยนะคะ ทางร้านจะช่วยประเมินราคาเบื้องต้นให้ค่ะ"],
];
const SAID = `lower(${TEXT})`;
const hasWord = (words) => words.map((w) => `contains(${SAID}; "${w}")`).join(" | ");
const ANSWER = QUESTIONS.reduceRight((rest, [words, text]) => `if(${hasWord(words)}; "${text}"; ${rest})`, `""`);
const ASKED = `if((${hasWord(GOLD_WORDS)}) & (${hasWord(QUESTIONS.flatMap(([words]) => words))}) & ((${hasWord(OTHER_SERVICE)}) = false); "true"; "false")`;

// ---- module helpers
const modules = [];
const add = (m) => {
  if (!m.id || modules.some((x) => x.id === m.id)) throw new Error(`module number ${m.id} is missing or used twice`);
  modules.push({ version: 1, config: {}, ...m }); return m.id;
};
let extra = 200;
// Make numbers modules itself, so a change must not shift the ids already in use.
const useIds = (ids, build) => { const keep = extra; extra = null; const real = nextId; let i = 0; nextId = () => ids[i++]; build(); nextId = real; extra = keep; };
let nextId = () => extra++;
// modules added later take numbers from 400 up, for the same reason
let late = 400;
// the same for the modules of 2026-12-29 (unreadable state): numbers from 700 up
let later = 700;
const laterIds = (build) => { const keep = late; late = later; const out = lateIds(build); later = late; late = keep; return out; };
// and for those of F8 and the error route of a failed state read: numbers from 800 up
let latest = 800;
const latestIds = (build) => { const keep = late; late = latest; const out = lateIds(build); latest = late; late = keep; return out; };
const lateIds = (build) => { const keep = nextId; nextId = () => late++; const out = build(); nextId = keep; return out; };
// ids of their own for the note of the run, so that no id that existed before it changes
let noteId = 900;
const noteIds = (build) => { const keep = late; late = noteId; const out = lateIds(build); noteId = late; late = keep; return out; };
// and for those of 2026-12-30 (two runs side by side, a lock left behind): numbers from 1000 up
let raceId = 1000;
const raceIds = (build) => { const keep = late; late = raceId; const out = lateIds(build); raceId = late; late = keep; return out; };
// and for the notice about an unknown cost of 2026-12-31 (D1): numbers from 1100 up
let costId = 1100;
const costIds = (build) => { const keep = late; late = costId; const out = lateIds(build); costId = late; late = keep; return out; };
const handler = (id, directive) => add({ id: nextId(), module: `builtin:${directive}`, parent: { moduleId: id, kind: "errorHandler" }, config: directive === "Resume" ? { mapper: {} } : {} });
const route = (moduleId, index, name, conditions) => ({ parent: { moduleId, kind: "route", index }, filter: { name, conditions } });
const setVars = (at, vars) => add({ module: "util:SetVariables", ...at, config: { mapper: { variables: Object.entries(vars).map(([name, value]) => ({ name, value })) } } });
const getRecord = (at, store, key) => {
  add({ module: "datastore:GetRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, returnWrapped: false } } });
  handler(at.id, "Resume");
};
const putRecord = (at, store, key, data, overwrite = true) => {
  add({ module: "datastore:AddRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, overwrite, data } } });
};
const ALERT_KEY = (id) => `alert:${e(NOW)}:${id}:${e(`substring(sha256(${empty("1.value")}; "hex"; "alert"); 0; 12)`)}`;
const staff = (at, text, more = {}, record = text) => {
  add({ module: "telegram:SendReplyMessage", ...at, config: { parameters: { __IMTCONN__: "__STAFF_TELEGRAM_CONNECTION_ID__" }, mapper: { chatId: "__STAFF_CHAT_ID__", text, parseMode: "", disableWebPagePreview: true, ...more } } });
  // never lose the customer's reply because Telegram is down: the alert is kept in the state store, then the flow goes on
  const end = nextId();
  lateIds(() => {
    const kept = nextId();
    putRecord({ id: kept, label: "เก็บการแจ้งเตือนที่ส่งไม่สำเร็จ", parent: { moduleId: at.id, kind: "errorHandler" } }, "STATE", ALERT_KEY(at.id), { record_key: ALERT_KEY(at.id), page_id: "__PAGE_ID__", status: "alert_failed", alert_text: record, expires_ts: 0, created_at: "{{now}}" });
    handler(kept, "Resume");
    add({ id: end, module: "builtin:Resume", follows: kept, config: { mapper: {} } });
  });
};
// what runs when a module fails: staff are told first, then the directive
const failAlert = (id, directive, text) => {
  const end = nextId();
  lateIds(() => { const a = nextId(); staff({ id: a, label: "แจ้งพนักงาน: บันทึกไม่สำเร็จ", parent: { moduleId: id, kind: "errorHandler" } }, text); add({ id: end, module: `builtin:${directive}`, follows: a, config: directive === "Resume" ? { mapper: {} } : {} }); });
};
const graph = (at, mapper) => add({
  module: "http:MakeRequest", version: 4, ...at,
  config: {
    parameters: { authenticationType: "apiKeyConnection", apiKeyAccount: "__PAGE_TOKEN_HTTP_CONNECTION_ID__" },
    mapper: { parseResponse: true, stopOnHttpError: true, allowRedirects: false, shareCookies: false, requestCompressedContent: true, timeout: 20, ...mapper },
  },
});
// Customer text holds only fixed words, numbers and table labels, so it needs no JSON escaping at run time.
const jsonText = (text) => text.split(/(\{\{.*?\}\})/).map((p, i) => (i % 2 ? p : JSON.stringify(p).slice(1, -1))).join("");
// "more" goes to the HTTP module; "problem" is what staff read when it fails
const SEND_PROBLEM = "ส่งข้อความถึงลูกค้าไม่สำเร็จ กรุณาตอบเองใน Messenger";
const customer = (at, text, to = SENDER, onFail = (last) => last, problem = SEND_PROBLEM, more = {}) => {
  graph(at, { ...more, url: `${GRAPH}/me/messages`, method: "post", contentType: "json", inputMethod: "jsonString",
    jsonStringBodyContent: `{"recipient":{"id":"${e(to)}"},"messaging_type":"RESPONSE","message":{"text":"${jsonText(text)}"} }` });
  const a = nextId();
  staff({ id: a, label: "แจ้งพนักงาน: ส่งลูกค้าไม่สำเร็จ", parent: { moduleId: at.id, kind: "errorHandler" } }, `[PRECIOUS AI] ${problem}\nPSID: ${e(to)}`);
  add({ id: nextId(), module: "builtin:Ignore", follows: onFail(a) });
};
// a price was sent and no clear answer came back: it may have arrived, so nobody may be told that it did not
const UNSURE = "ยืนยันไม่ได้ว่าราคาถึงลูกค้า กรุณาตรวจในกล่องข้อความเพจก่อนส่งเอง";
const STATE_FIELDS = ["item_id", "item_ts", "photo_url", "photo_url_2", "photo_url_3", "photo_mid", "attempts", "weight_grams", "declared_metal", "declared_grade", "declared_doubt", "request_id", "v_object", "v_metal", "v_stamp", "v_condition", "v_confidence", "v_metal_confidence", "v_flags", "v_notes", "v_checks", "v_grade_read", "v_est_grade", "v_est_confidence", "v_est_basis", "ai_model", "ai_tokens_in", "ai_tokens_out", "expires_ts", "human_until_ts", "day_ts", "day_count", "created_at"]; // offer_* fields live only until the item is closed
const QUOTA_FIELDS = ["day_ts", "day_count"];
const STATE_RECORD = JSON.parse(readFileSync(here("data-structures.json"), "utf8")).kairichy_precious_state.map((f) => f.name); // the whole record
// Meta may deliver a message again up to 36 hours later, behind newer ones. last_mid knows the newest message only, so the
// last 60 that were acted on (staff replies too) stay in the record as short marks, newest first. The id itself is not kept.
const SEEN_KEPT = 60, SEEN_MARK = `substring(sha256(${MID}; "hex"; "seen"); 0; 12)`;
const seenNow = (from) => `|${e(SEEN_MARK)}${e(`substring(${empty(`${from}.seen_mids`)}; 0; ${(SEEN_KEPT - 1) * 13})`)}`;
const saveState = (at, over, keep = QUOTA_FIELDS, who = SENDER, from = 3, then = "กรุณาดูแลลูกค้ารายนี้เองในกล่องข้อความเพจ ระบบจะไม่เรียก AI ซ้ำ") => {
  putRecord(at, "STATE", e(who), { record_key: e(who), page_id: e(PAGE), status: `{{${from}.status}}`, last_mid: e(MID), seen_mids: seenNow(from), ...Object.fromEntries(keep.map((f) => [f, `{{${from}.${f}}}`])), expires_ts: 0, created_at: "{{now}}", ...over });
  failAlert(at.id, "Ignore", `[PRECIOUS AI] บันทึกสถานะไม่สำเร็จ: ${at.label}\nรายการ: ${over.item_id ?? `{{${from}.item_id}}`}\nPSID: ${e(who)}\n${then}`);
};

// a closed item keeps no photo links; an update cannot empty a field, so "-" stands for none
const NO_PHOTOS = { photo_url: "-", photo_url_2: "-", photo_url_3: "-" };
// Only what this run found out is written. What another run saved meanwhile (a staff reply, a photo) stays in the record.
const patchState = (at, over, { key = e(SENDER), upsert = false, seen = 3 } = {}) => {
  add({ module: "datastore:UpdateRecord", ...at, config: { parameters: { datastore: "__DS_STATE__" }, mapper: { key, upsert, data: { last_mid: e(MID), seen_mids: seenNow(seen), ...over } } } });
  failAlert(at.id, "Ignore", `[PRECIOUS AI] บันทึกสถานะไม่สำเร็จ: ${at.label}\nรายการ: ${over.item_id ?? "{{3.item_id}}"}\nPSID: ${e(SENDER)}\nกรุณาดูแลลูกค้ารายนี้เองในกล่องข้อความเพจ ระบบจะไม่เรียก AI ซ้ำ`);
};
// A second look at a record, right before it is written. Make has no conditional write, so this makes the gap between
// reading and writing one step wide; it does not close it.
const readAgain = (at, store, key) => raceIds(() => { const id = nextId(); getRecord({ id, ...at }, store, key); return id; });

// ==== 1. trigger and entry gate
add({ id: 1, module: "gateway:CustomWebHook", label: "Webhook ใหม่ของ Precious AI", root: "main" });
// Meta's one-time GET check has no body: a body here would be an unsigned message trying to get in
const HANDSHAKE = [is(empty("1.value"), ""), cond(e(empty("1.`hub.challenge`")), "text:notequal", ""), cond(e(empty("1.`hub.verify_token`")), "text:equal", "__VERIFY_TOKEN__")];
// our own bot's echoes stop here, before anything is read
// (only when the delivery holds nothing else: a customer's message may share it with an echo). This looks at the raw
// JSON, so it matches whole keys with their quotes: a quote that a customer types arrives as \" and can never form one.
// decodeURL makes the quotes, which a Make formula cannot hold in its own text.
const RAW = empty("1.value");
const jsonKey = (k, v = "") => `decodeURL("%22${k}%22:${v}")`;
const keys = (k, v) => `(length(split("#" + ${RAW} + "#"; ${jsonKey(k, v)})) - 1)`;
const OWN_ECHO = `if((${keys("is_echo", "true")} > 0) & (${keys("is_echo", "true")} >= ${keys("sender")}) & (${keys("is_echo", "true")} >= ${keys("timestamp")}) & (${keys("app_id")} >= ${keys("is_echo", "true")}) & (contains(${RAW}; "__PAGE_INBOX_APP_ID__") = false); "true"; "false")`;
useIds([267], () => getRecord({ id: CONFIG, label: "Config: โหมด เพดานราคา และกุญแจตรวจลายเซ็น", follows: 1, filter: { name: "ไม่ใช่ echo ของบอทเอง", conditions: [[is(OWN_ECHO, "false")]] } }, "CONFIG", "precious_ai"));
// no config, no keys: nothing can be checked, so nothing is read or answered. Staff are told that something is waiting.
// The delivery is unverified at this point, so none of its text goes into the alert.
const GATE = lateIds(() => {
  const gate = nextId(), alert = nextId(), unset = (f) => cond(e(`length(${empty(`${CONFIG}.${f}`)})`), "number:less", "32");
  const has = (...k) => k.map((x) => `contains(${RAW}; ${jsonKey(x)})`).join(" | ");
  add({ id: gate, module: "builtin:BasicRouter", label: "อ่าน Config ได้ไหม", follows: CONFIG });
  staff({ id: alert, label: "แจ้งว่าอ่าน Config ไม่ได้", ...route(gate, 0, "ไม่มีกุญแจตรวจลายเซ็น", [
    [unset("meta_app_secret"), is(`if(contains(${RAW}; ${jsonKey("messaging")}) & (${has("message", "postback")}); "true"; "false")`, "true")],
    [unset("telegram_webhook_secret"), is(`if(${has("callback_query")}; "true"; "false")`, "true")],
  ]) }, `[PRECIOUS AI] อ่าน Config ไม่ได้ ระบบหยุดทำงานและไม่ได้ตอบลูกค้า\nมีข้อความประมาณ ${e(keys("message"))} รายการ หรือการกดปุ่มอนุมัติ ที่ยังไม่ได้อ่าน (ยังไม่ได้ตรวจลายเซ็น)\nเวลา: ${e(`formatDate(now; "DD/MM/YYYY HH:mm"; "Asia/Bangkok")`)}\nกรุณาเปิดกล่องข้อความเพจและตอบเอง แล้วตรวจ Data Store config`);
  return gate;
});
add({
  id: EVENT, module: "json:ParseJSON", label: "ลายเซ็นถูกต้อง → อ่านข้อความ", parent: { moduleId: GATE, kind: "route", index: 1 },
  filter: { name: "ลายเซ็น Meta / กุญแจ Telegram / ยืนยัน Webhook", conditions: [GENUINE.meta, GENUINE.telegram, HANDSHAKE] },
  config: { mapper: { json: e(`ifempty(1.value; "{}")`) } },
});
useIds([271], () => handler(EVENT, "Ignore"));
add({ id: 2, module: "builtin:BasicRouter", label: "ทางเข้า", follows: EVENT });
// One note per run. It is written before a customer's message is worked on and wiped when the run is through, so a note
// that is still there when the next event of anyone starts belongs to a run that broke off. Staff hear of it, and the
// broken message is left to them, however often it comes again: part of the work, or an answer, may have gone out.
// A run that broke off with an AI request open is closed and told by 326 and 325 below, with its item and its money. The
// note stays until staff have been told, so a second break in between is followed up like any other.
// "RESERVED" alone says only that somebody is at work. It counts as broken once it is older than any run can live.
const JOB_OLD = `(${zero(`${CONFIG}.ai_job_at`)} < (${NOW} - ${LEASE_SEC}))`;
const JOB_OPEN = `(${empty(`${CONFIG}.ai_job_status`)} = "RESERVED") & (${empty(`${CONFIG}.ai_job_psid`)} = ifempty(${CONFIG}.run_open; "-"))`;
const OPEN_MID = `ifempty(${CONFIG}.run_open_mid; "-")`, BROKEN_MID = `ifempty(${CONFIG}.run_broken_mid; "-")`;
// a job that is not old yet: its run is still at work, or it has just broken off, and nobody can tell which
const JOB_YOUNG = `if(${JOB_OPEN}; if((${JOB_OLD}) | (${OPEN_MID} = "-") | (${OPEN_MID} = "AI"); "false"; "true"); "false")`;
const LEFT_MID = `if((${JOB_OPEN}) & ((${OPEN_MID} != "AI") | (${JOB_OLD})); "-"; ${OPEN_MID})`, NO_NOTE = { run_open: "-", run_open_mid: "-" };
const NOW_BROKEN = { ...NO_NOTE, run_broken_mid: e(`if((${OPEN_MID} = "-") | (${OPEN_MID} = "AI"); ${BROKEN_MID}; ${OPEN_MID})`) };
const notBroken = [not(MID, e(OPEN_MID)), not(MID, e(BROKEN_MID))];
const lost = (list) => `replace(${list}; ":RESERVED|"; ":LOST|")`;
// ai_hold as it stands plus a new reason ("OK" = none). A stop that is already there, the owner's above all, is never lifted
// or replaced: a new reason is added behind it.
const holdWith = (held, reason) => `if(${reason} = "OK"; ifempty(${held}; "OK"); if(ifempty(${held}; "OK") = "OK"; ${reason}; ${held} + " / " + ${reason}))`;
// a reservation older than LEASE_SEC belongs to a run that broke off, whoever writes next. Staff are told once; its money
// stays booked; the queue goes on. A younger one may still be at work: it is left alone, and its note (below) tells staff
// once, without a pause: if the run is alive its report follows.
add({ id: 326, module: "datastore:UpdateRecord", label: "ปิดรายการที่ค้าง (ยอดจองคงไว้)", ...route(2, 0, "มีรายการ AI ค้างจากรอบก่อน", [[is(empty(`${CONFIG}.ai_job_status`), "RESERVED"), is(`if(${JOB_OLD}; "true"; "false")`, "true")]]), config: { parameters: { datastore: "__DS_CONFIG__" }, mapper: { key: "precious_ai", upsert: false, data: { run_open: e(empty(`${CONFIG}.ai_job_psid`)), run_open_mid: e(`if(${OPEN_MID} = "-"; "AI"; ${OPEN_MID})`), ai_job_status: "LOST", ai_hold: e(holdWith(`${CONFIG}.ai_hold`, `"รายการหยุดกลางคัน ยืนยันต้นทุนจริงไม่ได้ ต้องตรวจยอดที่ OpenRouter ก่อนใช้ต่อ"`)), ai_items: e(lost(empty(`${CONFIG}.ai_items`))), ai_items_prev: e(lost(empty(`${CONFIG}.ai_items_prev`))) } } } });
useIds([327], () => staff({ id: 325, label: "แจ้งรายการที่ค้าง", follows: 326 }, `[PRECIOUS AI] รายการก่อนหน้าหยุดกลางคัน (ค้างเกิน ${LEASE_SEC / 60} นาที นานกว่าที่ Make ให้หนึ่งรอบทำงาน)\nรายการ: ${e(empty(`${CONFIG}.ai_job_item`))}\nคำขอ: ${e(empty(`${CONFIG}.ai_job_request`))}\nPSID: ${e(empty(`${CONFIG}.ai_job_psid`))}\nไม่เรียก AI ซ้ำ และหยุดใช้ AI ทุกรายการจนกว่าเจ้าของจะตรวจยอด (ช่อง ai_hold)\nกรุณาตรวจและตอบลูกค้าเองในกล่องข้อความเพจ`));
useIds([328], () => failAlert(326, "Ignore", `[PRECIOUS AI] ปิดรายการ AI ที่ค้างไม่สำเร็จ ระบบไม่เรียก AI จนกว่าจะปิดได้\nรายการ: ${e(empty(`${CONFIG}.ai_job_item`))}\nคำขอ: ${e(empty(`${CONFIG}.ai_job_request`))}\nPSID: ${e(empty(`${CONFIG}.ai_job_psid`))}\nกรุณาตรวจและตอบลูกค้าเองในกล่องข้อความเพจ`));
// Meta may put many events in one delivery, and the flow reads the first. Everything else a customer sent, and a
// first event of a kind the flow cannot read, is reported to staff. This comes before the first event is worked on,
// so a run that breaks off cannot take the others with it. Echoes need no report; anything unclear is reported.
const FIRST_READ = `if((${PAGE} = "__PAGE_ID__") & (${ECHO} = "false") & (${PSID} != "") & ((${TEXT} != "") | (${image(1)} != "")); 1; 0)`;
// receipts, a sticker, and events of another page are left alone, as before
const FIRST_NOISE = `if((${ECHO} = "false") & (${FIRST_READ} = 0) & ((${ev("read.watermark")} != "") | (${ev("delivery.watermark")} != "") | (${ev("message.attachments.1.payload.sticker_id")} != "") | ((${PAGE} != "") & (${PAGE} != "__PAGE_ID__"))); 1; 0)`;
const ECHOES = times(`join(map(map(${EVENTS}; "message"); "is_echo"); ",")`, "true");
const UNREAD = `(length(${EVENTS}) - ${ECHOES} - ${FIRST_READ} - ${FIRST_NOISE})`;
const PER_ALERT = 150, ALERTS = 7; // 150 ids fit in one Telegram message; Meta sends at most 1,000 events at once
const unreadAlert = (id, n, at) => useIds([id + 1], () => staff({ id, label: `แจ้งข้อความที่ไม่ได้อ่าน (${n + 1}/${ALERTS})`, ...at },
  `[PRECIOUS AI] มีข้อความที่ระบบไม่ได้อ่าน ${e(UNREAD)} รายการ (Meta ส่งมา ${e(`length(${EVENTS})`)} เหตุการณ์ในชุดเดียว) ส่วนที่ ${n + 1}\nPSID ที่ต้องตรวจ: ${e(`join(map(map(slice(${EVENTS}; ${FIRST_READ} + ${n * PER_ALERT}; ${FIRST_READ} + ${(n + 1) * PER_ALERT}); "sender"); "id"); " ")`)}\nกรุณาเปิดกล่องข้อความเพจและตอบลูกค้าเหล่านี้เอง${n === ALERTS - 1 ? " หากมีมากกว่านี้ ให้ตรวจทุกข้อความในเวลานี้" : ""}`));
const FROM_META = [is(empty(`${EVENT}.object`), "page")];
unreadAlert(379, 0, route(2, 1, "มีข้อความที่ระบบไม่ได้อ่าน", [[...FROM_META, cond(e(UNREAD), "number:greater", "0")]]));
for (let n = 1; n < ALERTS; n++) unreadAlert(379 + 2 * n, n, { follows: 377 + 2 * n, filter: { name: `เกิน ${n * PER_ALERT} เหตุการณ์`, conditions: [[cond(e(`length(${EVENTS}) - ${FIRST_READ}`), "number:greater", String(n * PER_ALERT))]] } });
// Staff may answer by hand in the same delivery, behind the first event. Each such reply is looked up on its own and
// closes that customer's conversation, exactly as a reply that comes alone does (module 11). This runs before the first
// event is worked on, so the state read below already says that staff have the chat, and a run that breaks off loses nothing.
latestIds(() => {
  const [each, save] = [nextId(), nextId()], to = e(`${each}.recipient.id`), byHand = [is(empty(`${each}.sender.id`), "__PAGE_ID__"), not(empty(`${each}.recipient.id`), ""), is(`if(ifempty(${each}.message.is_echo; false) = true; "true"; "false")`, "true")];
  add({ id: each, module: "builtin:BasicFeeder", label: "ดูทุกเหตุการณ์ในชุด หาคำตอบของพนักงาน", ...route(2, 2, "หลายเหตุการณ์ และมี echo", [[...FROM_META, cond(e(`length(${EVENTS})`), "number:greater", "1"), cond(e(ECHOES), "number:greater", "0")]]), config: { mapper: { array: e(EVENTS) } } });
  // an update keeps the day's photo count without reading the record first; a customer without a record gets one
  add({ id: save, module: "datastore:UpdateRecord", label: "พนักงานตอบเองในชุดเดียวกัน → บอทพัก 30 นาที", follows: each, filter: { name: "คำตอบของพนักงาน ไม่ใช่ของบอท", conditions: [[...byHand, is(empty(`${each}.message.app_id`), "")], [...byHand, is(empty(`${each}.message.app_id`), "__PAGE_INBOX_APP_ID__")]] },
    config: { parameters: { datastore: "__DS_STATE__" }, mapper: { key: to, upsert: true, data: { record_key: to, page_id: "__PAGE_ID__", status: "human", human_until_ts: e(`${NOW} + ${HUMAN_PAUSE_SEC}`), expires_ts: 0, created_at: "{{now}}" } } } });
  failAlert(save, "Ignore", `[PRECIOUS AI] พนักงานตอบลูกค้าแล้ว แต่พักบอทไม่สำเร็จ บอทอาจตอบข้อความถัดไปของลูกค้ารายนี้\nPSID: ${to}\nกรุณาดูแลลูกค้ารายนี้เองในกล่องข้อความเพจ`);
});
// The same question about the first customer, answered from the delivery alone, for when that save did not work. It can
// only err towards silence (a bot echo to this customer next to a staff reply to another), and then staff are told.
const STAFF_HERE = `if((${ECHO} = "false") & ((${ECHOES} > ${keys("app_id")}) | contains(${RAW}; "__PAGE_INBOX_APP_ID__")) & contains("|" + join(map(map(${EVENTS}; "recipient"); "id"); "|") + "|"; "|" + ${PSID} + "|"); "true"; "false")`;
add({
  id: 10, module: "gateway:WebhookRespond", label: "ยืนยัน Webhook กับ Meta",
  ...route(2, 3, "Meta verify (token ต้องตรง)", [HANDSHAKE]),
  config: { mapper: { status: 200, body: e("1.`hub.challenge`"), headers: [{ key: "Content-Type", value: "text/plain" }] } },
});
const ourPage = is(PAGE, "__PAGE_ID__");
// A customer without a record is new: Make answers that read with nothing. A read that fails is something else: the
// customer may be half way through an item, so nothing is answered, asked of the AI or saved, and staff take over.
// In case Make reports a missing record as an error too, the key is looked up once: only a clear "no" makes a new customer.
// What Make itself says about the failure, for staff. An error handler may find it under the failed module or under
// "error" alone, so both are read. A part that Make does not give is reported as missing, never filled in.
const NO_DATA = "ไม่มีข้อมูล";
const errorPart = (id, field, max) => `substring(replace(replace(ifempty(ifempty(${id}.error.${field}; error.${field}); "${NO_DATA}"); newline; " "); carriagereturn; " "); 0; ${max})`;
const readState = (at, key) => {
  add({ module: "datastore:GetRecord", ...at, config: { parameters: { datastore: "__DS_STATE__" }, mapper: { key, returnWrapped: false } } });
  const isNew = nextId();
  return laterIds(() => {
    const look = nextId();
    add({ id: look, module: "datastore:ExistRecord", label: "มีสถานะเดิมไหม", parent: { moduleId: at.id, kind: "errorHandler" }, config: { parameters: { datastore: "__DS_STATE__" }, mapper: { key } } });
    handler(look, "Resume");
    return { look, isNew };
  });
};
const { look: LOOK, isNew: IS_NEW } = readState({
  id: 3, label: "อ่านสถานะสนทนา (key = PSID)",
  ...route(2, 4, "เพจนี้เท่านั้น: รูป/ข้อความลูกค้า หรือพนักงานตอบเอง", [
    [ourPage, is(ECHO, "false"), not(PSID, ""), not(image(1), "")],
    [ourPage, is(ECHO, "false"), not(PSID, ""), not(TEXT, "")],
    [ourPage, is(ECHO, "true"), not(PSID, ""), is(ECHO_APP, "")],
    [ourPage, is(ECHO, "true"), not(PSID, ""), is(ECHO_APP, "__PAGE_INBOX_APP_ID__")],
  ]),
}, e(PSID));
add({ id: 5, module: "builtin:BasicRouter", label: "รูป / ข้อความ / พนักงาน", follows: 3 });

const status = empty("3.status");
// After a message that could not be read, the bot keeps out of that conversation for as long as a session lasts. An
// answer to the next message could otherwise rest on an item, a photo or a weight that the bot never saw.
const HOLD_LIST = `if(${zero(`${CONFIG}.read_hold_until_ts`)} > ${NOW}; ${empty(`${CONFIG}.read_hold_psids`)}; "")`;
// One entry per customer: |psid|@mark=end. The end stands there once another customer is added behind it; the last entry
// ends at read_hold_until_ts. The mark names the message whose run broke off: when it is in seen_mids that run did reach its
// end (only the note was left, or it was still at work), so there is nothing to pause for.
const MARK = (mid) => `substring(sha256(${mid}; "hex"; "seen"); 0; 12)`;
const myHold = (who) => `first(split(last(split("#" + ${HOLD_LIST}; ${fmt("|@id|", { id: who })})); "|"))`;
const holdEnd = `if(contains(${myHold(PSID)}; "="); parseNumber(last(split(${myHold(PSID)}; "="))); ${zero(`${CONFIG}.read_hold_until_ts`)})`;
const holdMark = `if(contains(${myHold(PSID)}; "@"); last(split(first(split(${myHold(PSID)}; "=")); "@")); "-")`;
const HELD = `if(contains(${HOLD_LIST}; ${fmt("|@id|", { id: PSID })}) = false; "false"; if(${holdEnd} <= ${NOW}; "false"; if(contains(${empty("3.seen_mids")}; ${holdMark}); "false"; "true")))`;
// a new entry behind the others. The one that was last gets its own end first, so nobody's pause grows with another's.
const addHold = (who, mark = "") => { const last = fmt("|@id|$", { id: who }); return e(`if(contains(${HOLD_LIST} + "$"; ${mark ? `"$$"` : last}); ${HOLD_LIST}; ${HOLD_LIST} + if(${HOLD_LIST} = ""; ""; "=" + ${CONFIG}.read_hold_until_ts) + ${fmt("|@id|", { id: who })}${mark ? ` + "@" + ${mark}` : ""})`); };
// the customer whose earlier message broke off: this event tells staff, and the bot does not go on with the item next to them
// (unless that message is in seen_mids: then its run got as far as saving, and what comes now is worked on)
const LEFT_HERE = `if(${LEFT_MID} = "-"; "false"; if((${empty(`${CONFIG}.run_open`)} = ${PSID}) & (contains(${empty("3.seen_mids")}; ${MARK(OPEN_MID)}) = false); "true"; "false"))`;
noteIds(() => {
  const [tell, shut, told, note, wipe] = Array.from({ length: 5 }, () => nextId()), who = empty(`${CONFIG}.run_open`);
  const aMessage = [image(1), TEXT].map((content) => [is(PAGE, "__PAGE_ID__"), is(ECHO, "false"), not(PSID, ""), not(MID, ""), not(content, ""), ...notBroken]);
  const keepNote = (id, label, at, data, onFail) => { add({ id, module: "datastore:UpdateRecord", label, ...at, config: { parameters: { datastore: "__DS_CONFIG__" }, mapper: { key: "precious_ai", upsert: false, data } } }); failAlert(id, "Resume", onFail); };
  staff({ id: tell, label: "แจ้งข้อความที่ระบบหยุดกลางคัน", ...route(2, 0.5, "มีข้อความค้างจากรอบก่อน", [[not(LEFT_MID, "-")]]) }, `[PRECIOUS AI] ติดตาม: ระบบหยุดกลางคันขณะดูแลลูกค้ารายนี้ (เรื่องนี้อาจเคยได้รับแจ้งแล้ว)\nPSID: ${e(who)}\nลูกค้าอาจได้หรือไม่ได้รับคำตอบ กรุณาตรวจแชตและตอบลูกค้ารายนี้เอง บอทพักกับลูกค้ารายนี้ 30 นาที${e(`if(${who} = ${PSID}; newline + "ข้อความล่าสุดของลูกค้ารายนี้ (" + if(${image(1)} != ""; "รูป"; "ข้อความ") + " รหัส " + ifempty(${MID}; "${NO_DATA}") + ") อาจยังไม่ได้ประมวลผล"; "")`)}\nการส่งราคาให้ลูกค้า: BLOCKED`);
  keepNote(shut, "ปิดข้อความค้างที่แจ้งแล้ว และพักบอทกับลูกค้ารายนี้ 30 นาที", { follows: tell }, { ...NOW_BROKEN, read_hold_psids: addHold(who, MARK(OPEN_MID)), read_hold_until_ts: e(`${NOW} + ${SESSION_SEC}`) }, `[PRECIOUS AI] ปิดข้อความค้างไม่สำเร็จ อาจมีข้อความติดตามเรื่องเดิมอีก\nPSID: ${e(who)}`);
  keepNote(told, "ปิดบันทึกของรายการ AI ที่แจ้งแล้ว", { follows: 325 }, NOW_BROKEN, `[PRECIOUS AI] ปิดบันทึกของรายการ AI ที่ค้างไม่สำเร็จ อาจมีข้อความติดตามเรื่องเดิมอีก\nPSID: ${e(empty(`${CONFIG}.ai_job_psid`))}`);
  keepNote(note, "จดว่ากำลังดูแลข้อความนี้", route(2, 3.5, "ข้อความลูกค้า", aMessage), { run_open: e(PSID), run_open_mid: e(MID) }, `[PRECIOUS AI] จดก่อนเริ่มดูแลข้อความไม่สำเร็จ ระบบทำงานต่อตามปกติ แต่ถ้าหยุดกลางคันจะไม่มีการแจ้งติดตาม\nPSID: ${e(PSID)}`);
  keepNote(wipe, "ดูแลข้อความนี้จบแล้ว", route(2, 9, "จบรอบ", aMessage), NO_NOTE, `[PRECIOUS AI] ลบบันทึกเมื่อจบรอบไม่สำเร็จ อาจมีข้อความติดตามเกินมา 1 ครั้ง ทั้งที่ข้อความนี้ดูแลจบแล้ว\nPSID: ${e(PSID)}`);
});
// The AI job of an earlier run is open and not old. Staff are told once, with the item; nothing is closed and nobody is
// paused, because that run may be alive. The note is marked first ("AI"), so a break in here is followed up by 900 above.
// The job itself is closed by its own run, or by 326 once it is too old to be alive.
raceIds(() => {
  const [mark, tell, done] = [nextId(), nextId(), nextId()], job = (f) => e(empty(`${CONFIG}.ai_job_${f}`));
  const save = (id, label, at, data) => { add({ id, module: "datastore:UpdateRecord", label, ...at, config: { parameters: { datastore: "__DS_CONFIG__" }, mapper: { key: "precious_ai", upsert: false, data } } }); failAlert(id, "Resume", `[PRECIOUS AI] ${label}ไม่สำเร็จ อาจมีข้อความติดตามเรื่องเดิมอีก\nPSID: ${job("psid")}`); };
  save(mark, "จดว่ากำลังแจ้งงาน AI ที่ยังไม่ปิด", route(2, 0.25, "งาน AI ของรอบก่อนยังไม่ปิด และยังไม่เก่า", [[is(JOB_YOUNG, "true")]]), { run_open: job("psid"), run_open_mid: "AI", run_broken_mid: e(OPEN_MID) });
  staff({ id: tell, label: "แจ้งงาน AI ที่ยังไม่ปิด", follows: mark }, `[PRECIOUS AI] ติดตาม: งาน AI ของลูกค้ารายนี้ยังไม่ปิด อาจกำลังทำอยู่ หรือหยุดกลางคัน (เรื่องนี้อาจเคยได้รับแจ้งแล้ว)\nรายการ: ${job("item")}\nคำขอ: ${job("request")}\nPSID: ${job("psid")}\nถ้าไม่มีรายงานของรายการนี้ตามมา ให้ตรวจแชตและตอบลูกค้าเอง ระบบไม่เรียก AI ซ้ำ และยังไม่เรียก AI ให้รายการอื่นจนกว่างานนี้จะปิด\nการส่งราคาให้ลูกค้า: BLOCKED`);
  save(done, "ปิดบันทึกของงาน AI ที่แจ้งแล้ว", { follows: tell }, NO_NOTE);
});
const SEEN = `if((${MID} != "") & contains(${empty("3.seen_mids")}; ${SEEN_MARK}); "true"; "false")`; // acted on before
// when the customer sent it, by Meta's clock in milliseconds (0 = not known). What was sent before the photo that opened the item does not
// belong to that item, however late it arrives: an old weight must never be used for a new piece. What was sent within
// 10 seconds of the photo is one burst, which Meta may hand over in another order, and is used as before.
const SENT_TS = `if(${ev("timestamp")} = ""; 0; parseNumber(${ev("timestamp")}))`;
const OLDER = `if((${SENT_TS} > 0) & (${SENT_TS} < (${zero("3.item_ts")} - 10000)); "true"; "false")`;
const firstTime = [is(ECHO, "false"), not(MID, e(`ifempty(3.last_mid; "-")`)), is(SEEN, "false"), cond(e(zero("3.human_until_ts")), "number:less", e(NOW))];
const fresh = [...firstTime, ...notBroken];
const fromCustomer = [is(HELD, "false"), is(LEFT_HERE, "false"), is(STAFF_HERE, "false"), ...fresh];
const askedOnce = [is(HELD, "false"), is(STAFF_HERE, "false"), ...firstTime]; // a gold question is saved before it is answered (288), so last_mid and seen_mids say whether it may be answered
const LIVE_SESSION = `if((${status} = "waiting_weight") & (${zero("3.expires_ts")} > ${NOW}); "true"; "false")`;
const dayOver = `(${NOW} - ${zero("3.day_ts")}) > 86400`;

saveState({ id: 11, label: "พนักงานตอบเอง → บอทพัก 30 นาที", ...route(5, 0, "ข้อความจากพนักงานในกล่องเพจ", [[is(ECHO, "true"), is(SEEN, "false")]]) },
  { status: "human", human_until_ts: e(`${NOW} + ${HUMAN_PAUSE_SEC}`) }, QUOTA_FIELDS, PSID);

const [HELD_ALERT, PAUSE] = laterIds(() => [nextId(), nextId()]);
const KIND = `if(${ECHO} = "true"; "พนักงานตอบในกล่องข้อความ"; if(${image(1)} != ""; "รูป"; "ข้อความ"))`;
const notAnswered = (title, details) => `[PRECIOUS AI] ${title}\nPSID: ${e(PSID)}\nชนิด: ${e(KIND)}\nรหัสข้อความ: ${e(`ifempty(${MID}; "${NO_DATA}")`)}\nรายละเอียด: ${details}\nเวลา: ${e(`formatDate(now; "DD/MM/YYYY HH:mm"; "Asia/Bangkok")`)}\nยังไม่ได้ตอบลูกค้า ไม่ได้เรียก AI และไม่ได้แก้สถานะเดิม\nกรุณาตอบลูกค้ารายนี้เองในกล่องข้อความเพจ`;
laterIds(() => staff({ id: HELD_ALERT, label: "แจ้งว่าบอทไม่ตอบระหว่างพัก", ...route(5, 6, "พักบอทไว้ หรือพนักงานตอบในชุดเดียวกัน", [[is(HELD, "true"), is(LEFT_HERE, "false"), ...fresh], [is(STAFF_HERE, "true"), ...fresh]]) },
  notAnswered(e(`if(${HELD} = "true"; "ลูกค้าส่งข้อความเพิ่มระหว่างพักบอท (อ่านสถานะสนทนาไม่ได้ก่อนหน้านี้)"; "พนักงานตอบในกล่องข้อความพร้อมกับข้อความนี้ บอทจึงไม่ตอบ")`), e(`if(${HELD} = "true"; "อ่านสถานะได้แล้ว แต่ข้อความก่อนหน้ายังไม่ได้ประมวลผล"; "ยืนยันไม่ได้ว่าพักบอทกับลูกค้ารายนี้แล้ว")`))));
// The failed read is dealt with here, inside its own error route, which then ends the run. Nothing after module 3 has to
// recognise a stand-in value, so an unread state can never pass for a new customer. The run goes on in one case only:
// the store itself said that there is no record.
latestIds(() => {
  const [gate, why, alert, end] = [nextId(), nextId(), nextId(), nextId()], isNew = `if(ifempty(${LOOK}.exist; "unknown") = false; "true"; "false")`;
  add({ id: gate, module: "builtin:BasicRouter", label: "ลูกค้าใหม่ หรืออ่านสถานะไม่ได้", follows: LOOK });
  add({ id: IS_NEW, module: "builtin:Resume", ...route(gate, 0, "ยืนยันแล้วว่าไม่มีสถานะเดิม", [[is(isNew, "true")]]), config: { mapper: {} } });
  // a module of its own: if Make cannot work out what the error says, the alert and the pause below still happen
  setVars({ id: why, label: "อ่านรายละเอียด Error", ...route(gate, 1, "อ่านสถานะไม่ได้", [[is(isNew, "false")]]) }, { error_type: e(errorPart(3, "type", 60)), error_code: e(errorPart(3, "code", 60)), error_message: e(errorPart(3, "message", 300)) });
  handler(why, "Resume");
  staff({ id: alert, label: "แจ้งว่าอ่านสถานะสนทนาไม่ได้", follows: why }, notAnswered("อ่านสถานะสนทนาไม่ได้ ระบบไม่ได้ประมวลผลข้อความนี้",
    `${e(`if(ifempty(${LOOK}.exist; "unknown") = true; "มีสถานะเดิมอยู่ แต่อ่านไม่ได้"; "ตรวจไม่ได้ว่ามีสถานะเดิมหรือไม่")`)}${["type", "code", "message"].map((f) => `\nError ${f}: ${e(`ifempty(${why}.error_${f}; "${NO_DATA}")`)}`).join("")}`));
  add({ id: PAUSE, module: "datastore:UpdateRecord", label: "พักบอทกับลูกค้ารายนี้ 30 นาที", follows: alert, config: { parameters: { datastore: "__DS_CONFIG__" }, mapper: { key: "precious_ai", upsert: false, data: {
    read_hold_psids: addHold(PSID), read_hold_until_ts: e(`${NOW} + ${SESSION_SEC}`),
  } } } });
  add({ id: end, module: "builtin:Ignore", follows: PAUSE });
});
laterIds(() => failAlert(PAUSE, "Ignore", `[PRECIOUS AI] พักบอทไม่สำเร็จ บอทอาจตอบข้อความถัดไปของลูกค้ารายนี้\nPSID: ${e(PSID)}\nกรุณาตอบในกล่องข้อความเพจทันที บอทจะพักเองเมื่อพนักงานตอบ`));

const PLEASE_CHECK = "ขอบคุณค่ะ ทีมงานกำลังตรวจสอบข้อมูล และจะตอบกลับในแชตนี้นะคะ ราคาที่แน่นอนต้องตรวจชิ้นงานจริงที่สาขาค่ะ";
// moves a module that starts a route behind another one, which takes its place there
const goesAfter = (id, before) => { const m = modules.find((x) => x.id === id); for (const k of ["parent", "filter", "follows"]) delete m[k]; Object.assign(m, typeof before === "object" ? before : { follows: before }); };
const handover = (id, at, why, over = {}, weight = `if(6.weight > 0; 6.weight; "ไม่มี")`, item = "3.item_id", note = "") => {
  staff({ id, label: "ส่งต่อพนักงาน", ...at }, `[PRECIOUS AI] ส่งต่อพนักงาน\nเหตุผล: ${why}${note}\nรายการ: ${e(item ? `ifempty(${item}; "ไม่มี")` : `"ยังไม่เริ่มรายการ"`)}\nPSID: ${e(SENDER)}\nน้ำหนักที่แจ้ง: ${e(weight)}\nความพร้อมในการเสนอราคา: NOT_READY\nการส่งราคาให้ลูกค้า: BLOCKED`);
  customer({ id: id + 1, label: "แจ้งลูกค้าว่าส่งต่อ", follows: id }, PLEASE_CHECK);
  patchState({ id: id + 2, label: "ปิดรายการ: ส่งต่อ", follows: id + 1 }, { status: "handover", ...NO_PHOTOS, handover_reason: why, expires_ts: e(`${NOW} + ${PENDING_SEC}`), ...(item ? { item_id: `{{${item}}}` } : {}), ...over });
};

// what an error handler does when a run cannot go on. Every module that can fail has one: Make switches a webhook
// scenario off at its first unhandled error, and the queue would stand still behind it.
// close(at): closes the AI job. It comes first: a message that cannot be sent must not leave the job open.
const failed = (id, first, why, over, weight, item, close, note) => {
  const at = { parent: { moduleId: id, kind: "errorHandler" } };
  handover(first, at, why, over, weight, item, note);
  if (close) goesAfter(first, close(at));
  add({ id: first + 3, module: "builtin:Ignore", follows: first + 2 });
};

// ==== 2. photos
const hasPhoto = not(image(1), "");
const usedToday = e(`if(${dayOver}; 0; ${zero("3.day_count")})`);
// dated by the event itself, not by the clock: the same message delivered again on a later day keeps its number
const SENT_AT = `if(${ev("timestamp")} = ""; now; parseDate(substring(${ev("timestamp")}; 0; 10); "X"))`;
const idOf = (kind) => `${kind}-${e(`formatDate(${SENT_AT}; "YYYYMMDD"; "Asia/Bangkok")`)}-${e(`substring(sha256(${MID}; "hex"; ${SENDER}); 0; 12)`)}`;
const idText = (kind) => `"${kind}-" + formatDate(${SENT_AT}; "YYYYMMDD"; "Asia/Bangkok") + "-" + substring(sha256(${MID}; "hex"; ${SENDER}); 0; 12)`; // the same, inside a formula
const ITEM_ID = idOf("KR"); // one per item: it follows the item to the report, the button and the history
const notSeen = cond(ITEM_ID, "text:notequal", e(`ifempty(3.item_id; "-")`)); // the photo that opened the current item, delivered again
const newPhoto = [...fromCustomer, notSeen, is(OLDER, "false"), hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:less", String(MAX_PER_DAY))];
const countToday = { day_ts: e(`if(${dayOver}; ${NOW}; ${zero("3.day_ts")})`), day_count: e(`if(${dayOver}; 1; ${zero("3.day_count")} + 1)`) };

customer({ id: 12, label: "ถามน้ำหนัก ชนิด ความบริสุทธิ์", ...route(5, 1, "รูปใหม่", [newPhoto]) },
  "ได้รับรูปแล้วค่ะ รบกวนแจ้งน้ำหนักเป็นกรัม และถ้าทราบ แจ้งชนิดโลหะกับตราประทับหรือเปอร์เซ็นต์ด้วยนะคะ\nเช่น 5.25 กรัม ทอง 18K\n\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
// Photos as one text, a line each. An item keeps three; staff hear of any that is not kept or not used.
const urlsOf = (r) => ["photo_url", "photo_url_2", "photo_url_3"].map((f) => `if(${empty(`${r}.${f}`)} = "-"; ""; ${empty(`${r}.${f}`)})`);
const lines = (list) => list.map((x) => `if(${x} = ""; ""; ${x} + newline)`).join(" + ");
const linesIn = (x) => `(length(split("#" + ${x} + "#"; newline)) - 1)`;
const nth = (x, n) => e(`ifempty(get(split(${x}; newline); ${n}); "")`);
const JUST_SENT = lines([1, 2, 3].map(image));
const isLive = (r) => `(${empty(`${r}.status`)} = "waiting_weight") & (${zero(`${r}.expires_ts`)} > ${NOW}) & (${empty(`${r}.item_id`)} != "")`;
const photoNotice = (at, why) => raceIds(() => staff({ id: nextId(), label: "แจ้งว่ามีรูปที่ไม่ได้ใช้", ...at }, `[PRECIOUS AI] ลูกค้าส่งรูปที่ระบบไม่ได้ใช้ประเมิน\nเหตุผล: ${why}\nรายการ: ${e(`ifempty(3.item_id; "รายการใหม่")`)}\nPSID: ${e(SENDER)}\nรหัสข้อความ: ${e(MID)}\nกรุณาดูรูปทั้งหมดในกล่องข้อความเพจ`));
// The record is replaced as a whole here, so it is read once more first. If another photo opened an item meanwhile (two
// photos at once), this one joins that item; if staff answered meanwhile, their pause is kept.
const NEW_NOW = readAgain({ label: "อ่านสถานะอีกครั้งก่อนเริ่มรายการ", follows: 12 }, "STATE", e(SENDER)), JOIN = isLive(NEW_NOW);
const joined = (theirs, mine) => e(`if(${JOIN}; ${theirs}; ${mine})`), inner = (x) => x.slice(2, -2);
const OPENED = `if(${JOIN}; ${lines(urlsOf(NEW_NOW))}; "") + ${JUST_SENT}`;
saveState({ id: 13, label: "เริ่มรายการใหม่", follows: NEW_NOW }, {
  status: "waiting_weight", photo_url: nth(OPENED, 1), photo_url_2: nth(OPENED, 2), photo_url_3: nth(OPENED, 3), photo_mid: e(MID), attempts: 0,
  item_id: joined(`${NEW_NOW}.item_id`, idText("KR")), item_ts: joined(`${NEW_NOW}.item_ts`, SENT_TS), human_until_ts: e(`if(${zero(`${NEW_NOW}.human_until_ts`)} > ${NOW}; ${NEW_NOW}.human_until_ts; "")`),
  seen_mids: `|${e(SEEN_MARK)}${e(`substring(ifempty(${NEW_NOW}.seen_mids; ${empty("3.seen_mids")}); 0; ${(SEEN_KEPT - 1) * 13})`)}`,
  expires_ts: e(`${NOW} + ${SESSION_SEC}`), day_ts: joined(`${NEW_NOW}.day_ts`, inner(countToday.day_ts)), day_count: joined(`${NEW_NOW}.day_count`, inner(countToday.day_count)),
});
const TOO_MANY = "เกิน 3 รูปในรายการเดียว ระบบใช้ 3 รูปแรก";
photoNotice({ follows: 13, filter: { name: "มีรูปเกิน 3", conditions: [[cond(e(linesIn(OPENED)), "number:greater", "3")], [not(image(4), "")]] } }, TOO_MANY);
// one more photo for the open item. It is written first and the AI list is read after that: either the request is in the
// list by then (staff are told here), or the photo was there before the request and the report below names it.
const ADD_NOW = readAgain({ label: "อ่านสถานะอีกครั้งก่อนเพิ่มรูป", ...route(5, 2, "รูปเพิ่มระหว่างรอน้ำหนัก", [[...fromCustomer, notSeen, is(OLDER, "false"), hasPhoto, is(LIVE_SESSION, "true")]]) }, "STATE", e(SENDER));
const MORE = `${lines(urlsOf(ADD_NOW))} + ${JUST_SENT}`;
patchState({ id: 14, label: "เพิ่มรูปในรายการเดิม (สูงสุด 3)", follows: ADD_NOW }, { photo_url_2: nth(MORE, 2), photo_url_3: nth(MORE, 3) }, { seen: ADD_NOW });
const LIST_NOW = readAgain({ label: "ดูว่า AI เริ่มรายการนี้แล้วหรือยัง", follows: 14 }, "CONFIG", "precious_ai");
const STARTED = `contains(${empty(`${LIST_NOW}.ai_items`)} + ${empty(`${LIST_NOW}.ai_items_prev`)}; "|" + ${empty("3.item_id")} + ":")`, STILL_OPEN = isLive(ADD_NOW);
photoNotice({ follows: LIST_NOW, filter: { name: "รูปนี้ไม่ได้ใช้ หรือตรวจไม่ได้", conditions: [[is(`if(${STARTED}; "true"; "false")`, "true")], [is(`if(${STILL_OPEN}; "true"; "false")`, "false")], [is(empty(`${LIST_NOW}.config_key`), "")], [cond(e(linesIn(MORE)), "number:greater", "3")], [not(image(4), "")]] } },
  e(`if(${STARTED}; "AI เริ่มประเมินรายการนี้ไปแล้ว"; if((${STILL_OPEN}) = false; "รายการปิดไปแล้วในเวลาเดียวกัน"; if(${empty(`${LIST_NOW}.config_key`)} = ""; "ตรวจไม่ได้ว่า AI เริ่มประเมินไปแล้วหรือยัง"; "${TOO_MANY}")))`));

// over the daily quota: tell staff once, then stay quiet until the day is over
handover(15, route(5, 4, "เกินโควตารายวัน (แจ้งครั้งเดียว)", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:equal", String(MAX_PER_DAY))]]),
  `ลูกค้าส่งรูปเกิน ${MAX_PER_DAY} รายการใน 24 ชั่วโมง`, { day_count: MAX_PER_DAY + 1 }, `"ไม่มี"`, null);

// ==== 3. text while a session is open
setVars({ id: 6, label: "ตรวจน้ำหนัก / ข้อมูลที่ลูกค้าแจ้ง", ...route(5, 3, "ข้อความระหว่างรอข้อมูล", [
  [...fromCustomer, is(OLDER, "false"), is(image(1), ""), not(TEXT, ""), is(status, "waiting_weight")],
  [...fromCustomer, is(OLDER, "false"), is(image(1), ""), not(TEXT, ""), is(status, "waiting_purity")],
]) }, {
  weight: e(typedWeight),
  d_metal: e(firstMatch(declaredText, METAL_WORDS, "")),
  d_grade: e(firstMatch(declaredText, GRADE_WORDS, "")),
  wants_human: e(`if(${anyOf(compact, HUMAN_WORDS)}; "true"; "false")`),
  doubt: e(`if(${anyOf(compact, DOUBT_WORDS)}; "true"; "false")`),
  open: e(`if(${zero("3.expires_ts")} > ${NOW}; "true"; "false")`),
  ai_day: e(`formatDate(now; "YYYY-MM-DD"; "Asia/Bangkok")`), ai_month: e(`formatDate(now; "YYYY-MM"; "Asia/Bangkok")`), // fixed here: one request is booked and settled in one month
  request_id: idOf("RQ"), // one per message: the message that leads to an AI request names that request
  started: e(NOW), img_mid: IMG_MID, purity_status: PURITY_STATUS, auto_enabled: String(AUTO_APPRAISAL_MODE),
});
useIds([339, 370, 371, 372, 373], () => failed(6, 334, "อ่านข้อความของลูกค้าไม่สำเร็จ", {}, `"ไม่มี"`));
add({ id: 7, module: "builtin:BasicRouter", label: "ขั้นตอนถัดไป", follows: 6 });

customer({ id: 20, label: "หมดเวลา", ...route(7, 0, "เกิน 30 นาที", [[is("6.open", "false")]]) }, "รายการนี้หมดเวลาแล้วค่ะ รบกวนส่งรูปอีกครั้งนะคะ");
patchState({ id: 21, label: "ปิดรายการหมดเวลา", follows: 20 }, { status: "expired", ...NO_PHOTOS });

const waiting = (s) => [is("6.open", "true"), is(status, s)];
const goodWeight = [cond("{{6.weight}}", "number:greaterorequal", "0.001"), // the exact opposite of badWeight: no weight may take both ways
  cond("{{6.weight}}", "number:less", "2000")];
const badWeight = (rest) => [[...rest, cond("{{6.weight}}", "number:less", "0.001")], [...rest, cond("{{6.weight}}", "number:greater", "1999.999")]];
const firstTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:less", "1")];
customer({ id: 22, label: "ถามน้ำหนักใหม่", ...route(7, 1, "น้ำหนักไม่ถูกต้อง (ครั้งแรก)", badWeight(firstTry)) }, "ขออภัยค่ะ รบกวนแจ้งน้ำหนักเป็นตัวเลขพร้อมหน่วยกรัมนะคะ เช่น 5.25 กรัม\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
patchState({ id: 23, label: "นับครั้งที่ถามซ้ำ", follows: 22 }, { attempts: 1, expires_ts: e(`${NOW} + ${SESSION_SEC}`) });

const secondTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:greater", "0")];
handover(24, route(7, 2, "ขอคุยกับพนักงาน / ไม่ทราบน้ำหนัก / ผิดซ้ำ", [[...waiting("waiting_weight"), is("6.wants_human", "true")], ...badWeight(secondTry), [...waiting("waiting_weight"), is("6.wants_human", "false"), ...goodWeight, is(empty("3.item_id"), "")]]), "ลูกค้าไม่ทราบน้ำหนัก ขอคุยกับพนักงาน พิมพ์น้ำหนักไม่ถูกต้อง 2 ครั้ง หรือรายการไม่มีรหัส");

// ==== 4. valuation: one pipeline, two sources (fresh vision result / saved one)
const pipeline = (base, at, v, weight, afterReport = (id) => id) => {
  const [P, C, K] = [base + 1, CONFIG, base + 3];
  // answers outside the known lists count as "not seen", whatever the AI sends
  const known = (x, list) => `switch(${empty(x)}; ${list.map((k) => `"${k}"; "${k}"`).join("; ")}; "")`;
  const metalSeen = known(v.metal, ["gold", "silver", "platinum", "white_gold"]);
  const gradeSeen = stampGrade(v.stamp);
  const [dMetal, dGrade] = [`ifempty(6.d_metal; ${empty("3.declared_metal")})`, `ifempty(6.d_grade; ${empty("3.declared_grade")})`];
  const METAL = `ifempty(${metalSeen}; ifempty(${dMetal}; "unknown"))`;
  const GRADE = `ifempty(${gradeSeen}; ifempty(${dGrade}; "none"))`;
  const SOURCE = `if((${gradeSeen} != "") & (${metalSeen} != ""); "stamp"; if((${dMetal} != "") | (${dGrade} != ""); "customer"; "none"))`;
  const [gradeRead, gradeGuess] = [v.gradeRead, v.estGrade].map((x) => known(x, Object.keys(FRACTION)));
  const AI_CONFLICT = `(${gradeSeen} != "") & (((${gradeRead} != "") & (${gradeRead} != ${gradeSeen})) | ((${gradeGuess} != "") & (${gradeGuess} != ${gradeSeen})))`;
  const DOUBT = `(6.doubt = "true") | (${empty("3.declared_doubt")} = "true")`;
  const CONFLICT = `((${dMetal} != "") & (${dMetal} != ${METAL})) | ((${dGrade} != "") & (${dGrade} != ${GRADE}))`;
  // The AI took its time. What came in meanwhile is looked up before the report: a photo that the AI did not get is named in
  // it, and a newer item of this customer is never closed in place of this one (its key is not used then).
  const seenAgain = base === 40 ? readAgain({ label: "อ่านสถานะอีกครั้งหลัง AI ตอบ", ...at }, "STATE", e(SENDER)) : 0;
  const count = (r) => urlsOf(r).map((x) => `if(${x} = ""; 0; 1)`).join(" + ");
  const NEWER = `(${empty(`${seenAgain}.item_id`)} != "") & (${empty(`${seenAgain}.item_id`)} != ${empty("3.item_id")})`, OWN_ITEM = e(`if(${NEWER}; "-"; ${SENDER})`);
  const LATE = seenAgain ? e(`if((${NEWER}) | ((${count(seenAgain)}) > (${count(3)})); newline + "[ลูกค้าส่งรูปเพิ่มระหว่างประเมิน ผลนี้ยังไม่ได้ใช้รูปนั้น กรุณาดูในกล่องข้อความเพจ]"; if(${empty(`${seenAgain}.record_key`)} = ""; newline + "[อ่านสถานะซ้ำไม่ได้ กรุณาดูว่าลูกค้าส่งรูปเพิ่มหรือไม่]"; ""))`) : "";
  getRecord({ id: P, label: "ราคาโลหะ (metal:grade)", ...(seenAgain ? { follows: seenAgain } : at) }, "PRICING", `${e(METAL)}:${e(GRADE)}`);
  nextId(); // id of a handler that no longer exists
  const { num, isMock, stale, absurd, problems, record } = priceRules(P, METAL, GRADE);
  const policy = policyRules(C);
  const platedStamp = ["GP", "GF", "GE", "PLATED"].map((w) => `contains(upper(${empty(v.stamp)}); "${w}")`).join(" | ");
  const PLATED = `contains(${v.flags}; "possible_plating") | ${platedStamp}`;
  const weak = (x) => `((${empty(x)} != "high") & (${empty(x)} != "medium"))`;
  const BUY_VALUE = `(round(${zero(weight)} * ${num("buy_price_per_gram")} * 100) / 100)`;
  const FEE = `(round(${BUY_VALUE} * ${policy.pct}) / 100)`;
  const NET = `(round((${BUY_VALUE} - ${FEE} - ${policy.thb}) * 100) / 100)`;
  const has = (code) => `contains(${v.flags}; "${code}")`;
  const weightOk = `(${zero(weight)} > 0) & (${zero(weight)} < 2000)`;
  const confirmed = `6.purity_status = "CONFIRMED"`;
  // The first true line blocks the price. An empty result is the only way to an offer.
  // Same rules as appraise.mjs; test.mjs compares the two. When only the last line (LOCKED) is left, the item has
  // an AI_ESTIMATE that staff may see. It is never an offer.
  const LOCKED = "ยังไม่ยืนยันความบริสุทธิ์ (UNCONFIRMED) รอพนักงานตรวจสอบ";
  const UNKNOWN_STAMP = `(trim(${empty(v.stamp)}) != "") & (${gradeSeen} = "")`;
  // rules that only a test of the real item can settle come first, so the status follows from the reason
  const PHYSICAL = [
    [CONFLICT, "ข้อมูลที่ลูกค้าแจ้งไม่ตรงกับตราประทับ"],
    [AI_CONFLICT, "เกรดที่ AI อ่านหรือคาดการณ์ไม่ตรงกับตราประทับ"],
    [DOUBT, "ลูกค้าแจ้งว่ามีงานชุบ อัญมณี หรืออาจไม่แท้"],
    [PLATED, "อาจเป็นงานชุบ"],
    [has("non_metal_parts"), "มีหินหรือส่วนที่ไม่ใช่โลหะ ต้องใช้น้ำหนักโลหะสุทธิ"],
    [UNKNOWN_STAMP, "ตราที่อ่านได้ไม่ตรงกับเกรดที่รู้จัก"],
  ];
  const REASONS = [
    ...PHYSICAL,
    [`${empty("3.item_id")} = ""`, "รายการไม่มีรหัส item_id"],
    [`(${weightOk}) = false`, "น้ำหนักไม่ครบหรือไม่ถูกต้อง"],
    [`(${empty(v.condition)} != "clear") & (${empty(v.condition)} != "partial")`, "ภาพไม่ชัด"],
    [has("multiple_items"), "มีหลายชิ้นในภาพ"],
    [`${METAL} = "unknown"`, "ไม่ทราบชนิดโลหะ"],
    [`${GRADE} = "none"`, "ไม่ทราบความบริสุทธิ์"],
    [`${weak(v.confidence)} | ${weak(v.metalConfidence)}`, "ความมั่นใจของการอ่านภาพต่ำ"],
    ...problems,
    ...policy.problems,
    [`${NET} <= 0`, "มูลค่าหลังหักส่วนหักไม่เหลือเป็นบวก"],
    [`(${confirmed}) = false`, LOCKED],
  ];
  const AI_STATUS = `switch(${empty(`${K}.reason`)}; ${PHYSICAL.map(([, text]) => `"${text}"; "PHYSICAL_VERIFICATION_REQUIRED"`).join("; ")}; "${LOCKED}"; "AI_ESTIMATE"; ""; "AI_ESTIMATE"; "NEEDS_MORE_DATA")`;
  const estimated = `(${K}.reason = "") | (${K}.reason = "${LOCKED}")`; // every rule but the purity lock passed
  const metalTh = (x) => `switch(${x}; "gold"; "ทอง"; "silver"; "เงิน"; "platinum"; "แพลทินัม"; "white_gold"; "ทองขาว (White Gold)"; "ไม่ทราบ")`;
  const gradeTh = `switch(${GRADE}; "9999"; "99.99%"; "999"; "99.9%"; "990"; "99%"; "965"; "96.5%"; "916"; "22K (916)"; "750"; "18K (750)"; "585"; "14K (585)"; "375"; "9K (375)"; "none"; "ไม่ทราบ"; ${GRADE})`;
  const money = (x) => `formatNumber(${x}; 2; "."; ",")`;
  const METAL_VALUE = `round(${zero(weight)} * ${num("purity_fraction")} * ${num("pure_price_per_gram")} * 100) / 100`;
  const QUOTE = `ประเมินเบื้องต้นจากรูปและน้ำหนักที่แจ้งค่ะ
ชนิด: ${e(metalTh(METAL))} ${e(gradeTh)}
ความบริสุทธิ์: ${e(`if(${confirmed}; "พนักงานตรวจสอบแล้ว"; "ยังไม่ยืนยัน")`)}
น้ำหนัก: ${e(weight)} กรัม
ราคารับซื้อเบื้องต้น: ${e(`if(${confirmed}; ${money(NET)}; "NOT_AVAILABLE")`)} บาท

ราคานี้ยังไม่ใช่ใบเสนอราคาค่ะ ราคาจริงขึ้นกับผลตรวจชิ้นงานที่สาขา`;
  const offerId = `{{3.item_id}}.${e(`${NOW} + ${PENDING_SEC}`)}`; // the item and the end of its approval window: one per report
  setVars({ id: K, label: "คำนวณมูลค่า (สูตรคงที่ ไม่ใช้ AI)", follows: P }, {
    reason: e(firstProblem(REASONS)),
    metal: e(METAL), grade: e(GRADE), source: e(SOURCE),
    metal_value: e(`if(${confirmed}; ${METAL_VALUE}; ignore)`), estimate: e(`if(${confirmed}; ${NET}; ignore)`),
    buy_value: e(BUY_VALUE), fee: e(FEE), net: e(NET), pure_value: e(METAL_VALUE), // staff see these only when `estimated`
    price_record: record, fee_record: policy.record, quote: jsonText(QUOTE), // ready for the JSON request; used only when reason is empty
    offer_id: offerId,
    button: `[{"text":"อนุมัติ ส่งราคานี้ให้ลูกค้า","callback_data":"ok:${e(SENDER)}:${offerId}"}]`,
    offer_snapshot: snapshot({ offer_id: offerId, item_id: "{{3.item_id}}", request_id: e(empty(v.request)), psid: e(SENDER), page_id: e(PAGE), metal: e(METAL), grade: e(GRADE), purity_source: e(SOURCE), purity_status: "{{6.purity_status}}", weight_grams: e(zero(weight)), amount: e(NET) }, record, policy.record, jsonText(QUOTE)),
  });
  useIds(base === 40 ? [344, 345, 346, 347, 348] : [353, 354, 355, 356, 357], () => failed(K, base === 40 ? 340 : 349, "คำนวณไม่สำเร็จ", undefined, undefined, undefined,
    base === 40 ? (at) => { const id = late; late += 2; return settle(id, at, "FAILED"); } : undefined, base === 40 ? COST_NOTE(true) : "")); // the AI was paid: its cost is known all the same
  const AUTO = "AUTO_APPRAISAL_MODE";
  // Automatic price: every condition must hold. Anything else goes to staff.
  const autoRule = [is(`${K}.reason`, ""), is("6.purity_status", "CONFIRMED"), is("6.auto_enabled", "true"), is(empty(`${C}.mode`), AUTO), is(`${K}.source`, "stamp"), is(empty(v.confidence), "high"), is(empty(v.metalConfidence), "high"), cond(e(zero(`${C}.auto_max_estimate_thb`)), "number:greaterorequal", `{{${K}.estimate}}`)];
  const staffRule = [[not(`${K}.reason`, "")], [not("6.purity_status", "CONFIRMED")], [not("6.auto_enabled", "true")], [not(empty(`${C}.mode`), AUTO)], [not(`${K}.source`, "stamp")], [not(empty(v.confidence), "high")], [not(empty(v.metalConfidence), "high")], [cond(`{{${K}.estimate}}`, "number:greater", e(zero(`${C}.auto_max_estimate_thb`)))]];
  const isAuto = `(${K}.reason = "") & (${confirmed}) & (6.auto_enabled = "true") & (${empty(`${C}.mode`)} = "${AUTO}") & (${K}.source = "stamp") & (${empty(v.confidence)} = "high") & (${empty(v.metalConfidence)} = "high") & (${K}.estimate <= ${zero(`${C}.auto_max_estimate_thb`)})`;
  const MODE = `if(6.auto_enabled = "true"; ifempty(${C}.mode; "PILOT_MODE"); "PILOT_MODE")`; // the mode in effect
  const ok = (x) => e(`if(${K}.reason = ""; ${x}; ignore)`);
  const H = base + 4, D = base + 5;
  const est = (x) => e(`if(${estimated}; ${x}; ignore)`);
  const clip = (x, n) => e(`substring(${empty(x)}; 0; ${n})`);
  // one record per item_id, written once: overwrite is off, so a repeated run can never replace it
  putRecord({ id: H, label: "บันทึกประวัติ (ก่อนส่ง เขียนครั้งเดียวต่อ item_id)", follows: K }, "HISTORY", "{{3.item_id}}", {
    valuation_id: "{{3.item_id}}", item_id: "{{3.item_id}}", request_id: e(empty(v.request)), page_id: e(PAGE), psid: e(SENDER),
    metal_type: `{{${K}.metal}}`, purity_grade: `{{${K}.grade}}`, visible_stamp: clip(v.stamp, 40), purity_source: `{{${K}.source}}`,
    weight_grams: e(zero(weight)), purity_verified: e(confirmed), purity_status: "{{6.purity_status}}",
    market_price: ok(`${P}.pure_price_per_gram`), metal_value: ok(`${K}.metal_value`), estimated_value: ok(`${K}.estimate`),
    price_source: ok(`${P}.price_source`), price_updated_at: ok(`${P}.updated_at`),
    confidence: e(empty(v.confidence)), image_reference: "{{3.photo_mid}}",
    valuation_status: e(`if(${K}.reason = ""; "preliminary"; "insufficient_data")`), status_reason: `{{${K}.reason}}`,
    // what the AI saw, what it guessed and what the customer said stay in separate fields
    appraisal_status: e(AI_STATUS), ai_estimate_thb: est(`${K}.net`), estimate_price_record: est(`${K}.price_record`), estimate_fee_record: est(`${K}.fee_record`),
    obs_object: clip(v.object, 60), obs_metal: e(metalSeen), obs_condition: e(empty(v.condition)), obs_metal_confidence: e(empty(v.metalConfidence)),
    est_grade: e(gradeGuess), est_confidence: clip(v.estConfidence, 10), est_basis: clip(v.estBasis, 120),
    cus_metal: e(dMetal), cus_grade: e(dGrade), cus_weight_g: e(zero(weight)),
    ai_model: clip(v.model, 60), ai_tokens_in: e(zero(v.tokensIn)), ai_tokens_out: e(zero(v.tokensOut)),
    offer_snapshot: ok(`${K}.offer_snapshot`), offer_hash: ok(seal(`${K}.offer_snapshot`)),
    mode: e(MODE), delivery: e(`if(${isAuto}; "auto"; "staff_review")`),
    prompt_version: PROMPT_VERSION, created_at: "{{now}}",
  }, false);
  failAlert(H, "Resume", `[PRECIOUS AI] บันทึกประวัติไม่สำเร็จ รายการนี้จะกดอนุมัติไม่ได้\nรายการ: {{3.item_id}}\nPSID: ${e(SENDER)}`);
  add({ id: D, module: "builtin:BasicRouter", label: "PILOT หรือ AUTO", follows: H });

  // -- staff review (PILOT_MODE, and every uncertain case in AUTO)
  const ready = (yes, no) => e(`if(${K}.reason = ""; ${yes}; ${no})`);
  const NONE = `"ไม่มีข้อมูล"`;
  const level = (x) => `switch(${empty(x)}; "high"; "สูง"; "medium"; "ปานกลาง"; "low"; "ต่ำ"; ${NONE})`;
  // "high" is shown only with evidence: a clear photo, and for the metal a stamp the table knows
  const imageLevel = `if((${empty(v.confidence)} = "high") & (${empty(v.condition)} != "clear"); "ปานกลาง"; ${level(v.confidence)})`;
  const metalLevel = `if(${metalSeen} = ""; ${NONE}; if((${empty(v.metalConfidence)} = "high") & (${gradeSeen} = ""); "ต่ำ"; ${level(v.metalConfidence)}))`;
  const noPrice = `(${empty(`${P}.metal_type`)} = "") | (ifempty(${P}.active; false) = false) | (${empty(`${P}.currency`)} != "THB") | (${empty(`${P}.price_source`)} = "") | (${absurd}) | ((${empty(`${P}.approved_by`)} = "") & ((${isMock}) = false))`;
  const MOCK_TAG = e(`if(${isMock}; " [MOCK ข้อมูลทดสอบ ไม่ใช่ราคาจริง]"; "")`);
  const oneLine = (x) => `replace(${x}; newline; " ")`; // text read from a photo must not be able to add report lines
  const BAR = "=".repeat(32);
  // -- second part: the appraisal (same content as report() in appraise.mjs, shortened to fit one Telegram message)
  const said = (x, n) => `if(${["บาท", "ราคา", "กรัม", "฿", "thb", "baht"].map((w) => `contains(lower(${empty(x)}); "${w}")`).join(" | ")}; "(ตัดออก: AI เขียนถึงราคาหรือน้ำหนัก)"; ifempty(substring(${oneLine(empty(x))}; 0; ${n}); ${NONE}))`;
  const gradeOr = (x) => `if((${empty(x)} = "") | (${empty(x)} = "none"); ${NONE}; ${x})`;
  const STATUS_TH = `switch(${AI_STATUS}; "AI_ESTIMATE"; "AI ประเมินเบื้องต้น ยังไม่ยืนยัน"; "PHYSICAL_VERIFICATION_REQUIRED"; "ต้องตรวจทองจริง"; "ข้อมูลไม่เพียงพอ")`;
  const from = (seenValue, value, none) => `if(${value} = "${none}"; "ไม่มี"; if(${seenValue} != ""; "ภาพ/ตราประทับ"; "ลูกค้าแจ้ง"))`;
  const WORKING = fmt("น้ำหนัก @g กรัม × รับซื้อ @b = @v บาท หักส่วนหัก @p% (@f) และค่าคงที่ @t", { g: zero(weight), b: money(num("buy_price_per_gram")), v: money(`${K}.buy_value`), p: policy.pct, f: money(`${K}.fee`), t: money(policy.thb) });
  const APPRAISAL = `

KAI RICHY AI GOLD APPRAISAL
${BAR}
รหัสรายการ: {{3.item_id}}
รหัสคำขอ: ${e(empty(v.request))}
สถานะการประเมิน: ${e(AI_STATUS)} (${e(STATUS_TH)})
เหตุผลที่ยังเสนอราคาไม่ได้: ${e(`ifempty(${K}.reason; "ไม่มี")`)}
[AI อ่านจากภาพ]
สภาพที่เห็น: ${e(said(v.notes, 160))}
ความบริสุทธิ์ที่ AI คาดการณ์: ${e(gradeOr(gradeGuess))} | ความมั่นใจ: ${e(level(v.estConfidence))}
เหตุผลที่คาดการณ์: ${e(said(v.estBasis, 120))}
(เป็นการคาดการณ์ ไม่ใช่ผลตรวจ และไม่ใช้คำนวณราคา)
[ลูกค้าแจ้ง]
โลหะ: ${e(`if(${dMetal} = ""; ${NONE}; ${metalTh(dMetal)})`)} | เกรด: ${e(gradeOr(dGrade))} | น้ำหนัก: ${e(`if(${weightOk}; ${weight}; ${NONE})`)}
[ผลตรวจทองจริงโดยพนักงาน]
ยังไม่มีผลตรวจจริง
[ค่าที่ใช้คำนวณ]
โลหะ: ${e(metalTh(`${K}.metal`))} (ที่มา: ${e(from(metalSeen, METAL, "unknown"))}) | เกรด: ${e(gradeOr(`${K}.grade`))} (ที่มา: ${e(from(gradeSeen, GRADE, "none"))}) | น้ำหนัก: ลูกค้าแจ้ง
[ราคาประเมินภายใน ยังไม่ยืนยัน ห้ามส่งลูกค้า]
ผลประเมิน: ${e(`if(${estimated}; ${money(`${K}.net`)}; "ไม่คำนวณ เพราะข้อมูลไม่ผ่านเงื่อนไข")`)}${e(`if(${estimated}; " บาท"; "")`)}
วิธีคำนวณ: ${e(`if(${estimated}; ${WORKING}; "-")`)}
[ต้องตรวจเพิ่ม]
ทดสอบความบริสุทธิ์และชั่งน้ำหนักของชิ้นงานจริง
AI แนะนำให้ตรวจ: ${e(said(v.checks, 160))}
${BAR}`;
  const TAIL = e(`if(${K}.reason = ""; newline + "ถ้ากดอนุมัติแล้วไม่มีข้อความยืนยันใน 2 นาที ให้กดซ้ำเพื่อดูสถานะ (ไม่ส่งราคาซ้ำ)"; "")`) + (base === 40 ? COST_NOTE(true) : "");
  // Wording and order fixed by the owner (2026-12-28). A price for the item appears only when reason is empty.
  staff({ id: base + 7, label: "ส่งรายงานให้พนักงานตรวจ", ...route(D, 0, "พนักงานตรวจก่อน", staffRule) }, `KAI RICHY PRECIOUS METAL AI
${BAR}
[สถานะระบบ]
โหมด: ${e(MODE)}
ประเภทข้อความ: ${e(`if(${isMock}; "รายงานทดสอบ"; "รายงานตรวจสอบภายใน")`)}
PSID: ${e(SENDER)}
[ข้อมูลจากภาพและข้อความ]
ประเภทเครื่องประดับ: ${e(`substring(${oneLine(`ifempty(${v.object}; "ไม่ระบุ")`)}; 0; 60)`)}
ประเภทโลหะที่คาดการณ์: ${e(metalTh(`${K}.metal`))}
น้ำหนัก: ${e(`if(${weightOk}; ${weight}; ${NONE})`)}${e(`if(${weightOk}; " กรัม"; "")`)}
ตราประทับที่อ่านได้: ${e(`substring(${oneLine(`ifempty(${v.stamp}; "อ่านไม่พบ")`)}; 0; 40)`)}
[ผลการตรวจสอบความบริสุทธิ์]
ความบริสุทธิ์: {{6.purity_status}}
สถานะ: ${e(`if(${confirmed}; "พนักงานตรวจสอบแล้ว"; "รอพนักงานตรวจสอบ")`)}
หมายเหตุ: ตราประทับที่อ่านได้ไม่ใช่หลักฐานยืนยันความบริสุทธิ์
[ความมั่นใจ]
ความมั่นใจในการอ่านภาพ: ${e(imageLevel)}
ความมั่นใจในการจำแนกโลหะ: ${e(metalLevel)}
ความพร้อมในการเสนอราคา: ${ready(`"READY"`, `"NOT_READY"`)}
[ข้อมูลราคา]
แหล่งราคา: ${e(`ifempty(${P}.price_source; ${NONE})`)}${MOCK_TAG}
เวลาที่อ้างอิง: ${e(`if(${empty(`${P}.updated_at`)} = ""; ${NONE}; formatDate(${P}.updated_at; "DD/MM/YYYY HH:mm"; "Asia/Bangkok"))`)}
ราคาอ้างอิง: ${e(`if(${noPrice}; ${NONE}; if(${stale}; "ไม่มีข้อมูล (ราคาหมดอายุ)"; ${money(num("pure_price_per_gram"))}))`)}${e(`if((${noPrice}) | (${stale}); ""; " บาท/กรัม (เนื้อโลหะบริสุทธิ์ 100%)")`)}${MOCK_TAG}
ราคาเสนอซื้อจริง: ${ready(money(`${K}.estimate`), `"NOT_AVAILABLE"`)}${ready(`" บาท"`, `""`)}
[การดำเนินการ]
สถานะ: ${ready(`"WAITING_FOR_STAFF_APPROVAL"`, `"WAITING_FOR_HUMAN_REVIEW"`)}
การส่งราคาให้ลูกค้า: BLOCKED${ready(`" จนกว่าพนักงานจะกดอนุมัติ (ภายใน 2 ชั่วโมง)"`, `""`)}
[หมายเหตุ]
ข้อมูลนี้เป็นการวิเคราะห์เบื้องต้น ไม่ใช่การรับรองความบริสุทธิ์
ต้องผ่านการตรวจสอบและอนุมัติจากพนักงานก่อนเสนอราคา
${BAR}${APPRAISAL}${TAIL}${LATE}`,
    { replyMarkupAssembleType: "reply_markup_enter", replyMarkup: `{"inline_keyboard":[${e(`if(${K}.reason = ""; ${K}.button; "")`)}]}` },
    `[PRECIOUS AI] ส่งรายงานให้พนักงานไม่สำเร็จ\nรายการ: {{3.item_id}}\nPSID: ${e(SENDER)}\nดูผลใน Data Store ประวัติด้วยรหัสรายการ${base === 40 ? COST_NOTE(true) : ""}`);
  customer({ id: base + 8, label: "แจ้งลูกค้าว่ากำลังตรวจ (ไม่มีราคา)", follows: afterReport(base + 7, 0) }, PLEASE_CHECK);
  patchState({ id: base + 9, label: "ปิดรายการ: รอพนักงาน", follows: base + 8 }, {
    status: e(`if(${K}.reason = ""; "awaiting_approval"; "staff_review")`), ...NO_PHOTOS, expires_ts: e(`${NOW} + ${PENDING_SEC}`), photo_mid: "{{3.photo_mid}}", item_id: "{{3.item_id}}", request_id: e(empty(v.request)),
    offer_id: ok(`${K}.offer_id`), offer_source: ok(`${K}.source`), offer_weight: ok(zero(weight)), offer_amount: ok(`${K}.estimate`),
    offer_snapshot: ok(`${K}.offer_snapshot`), offer_hash: ok(seal(`${K}.offer_snapshot`)), offer_metal: ok(`${K}.metal`), offer_grade: ok(`${K}.grade`), offer_price: ok(`${P}.buy_price_per_gram`),
    offer_price_record: ok(`${K}.price_record`), offer_text: ok(`${K}.quote`), // exactly what the customer will get; nothing is stored for a blocked item
    purity_status: "{{6.purity_status}}",
  }, seenAgain ? { key: OWN_ITEM, seen: seenAgain } : {});

  // -- automatic reply (AUTO_APPRAISAL_MODE)
  customer({ id: base + 10, label: "ส่งผลประเมินเบื้องต้นให้ลูกค้า", ...route(D, 1, "AUTO: ผ่านทุกเงื่อนไข", [autoRule]) }, `{{${K}.quote}}`, SENDER, undefined, UNSURE);
  patchState({ id: base + 11, label: "ปิดรายการ: ตอบอัตโนมัติ", follows: afterReport(base + 10, 1) }, { status: "done", ...NO_PHOTOS, expires_ts: 0, item_id: "{{3.item_id}}" }, seenAgain ? { key: OWN_ITEM, seen: seenAgain } : {});
};

// ==== AI budget: no request leaves unless every limit is set and not yet reached
const [DAY, MONTH] = ["6.ai_day", "6.ai_month"];
const [usedDay, usedMonth] = [["ai_day", DAY], ["ai_month", MONTH]].map(([f, now]) => `if(${empty(`${CONFIG}.${f}`)} = ${now}; ${zero(`${CONFIG}.${f}_count`)}; 0)`);
const [limitDay, limitMonth, limitThb] = Object.entries(AI_CEILING).map(([f, max]) => `if(${zero(`${CONFIG}.${f}`)} > ${max}; ${max}; ${zero(`${CONFIG}.${f}`)})`);
// money: reserved before the request, replaced by what it cost afterwards. A lost or timed-out request keeps its reservation.
const usedThb = `if(${empty(`${CONFIG}.ai_month`)} = ${MONTH}; ${zero(`${CONFIG}.ai_month_thb`)}; 0)`;
const satang = (x) => `(round((${x}) * 10000) / 10000)`;
const up = (x) => `(ceil((${x}) * 10000) / 10000)`; // a cost is never rounded down
const [IN, OUT] = ["prompt_tokens", "completion_tokens"].map((f) => zero(`31.body.usage.${f}`));
const costAt = ([i, o]) => up(`((${IN} * ${i}) + (${OUT} * ${o})) / 1000000 * ${THB_PER_USD}`);
const dearest = Object.values(AI_USD).sort((a, b) => b[1] - a[1])[0];
// the model that answered, as the response names it (claude-haiku-5.5 and claude-haiku-5-5-<date> are the same)
const ANSWERED = `replace(lower(${empty("31.body.model")}); "."; "-")`;
const byModel = (each, other) => Object.entries(AI_USD).reduceRight((rest, [m, usd]) => `if(contains(${ANSWERED}; "${m.replaceAll(".", "-")}"); ${each(usd)}; ${rest})`, other);
const NO_USAGE = `((${IN} <= 0) | (${OUT} <= 0))`;
// confirmed = OpenRouter named the charge (usage.cost, in USD) and the tokens. Then the dearer of two figures is booked:
// that charge, and tokens x price. Without a confirmed charge nothing is estimated: the whole reservation stays booked.
const COST = zero("31.body.usage.cost");
const KNOWN = `((${COST} > 0) & (${NO_USAGE} = false))`;
const CHARGED = up(`${COST} * ${THB_PER_USD}`);
const BOOKED_THB = `if(${KNOWN}; max(${byModel(costAt, costAt(dearest))}; ${CHARGED}); max(${AI_RESERVE_THB}; ${CHARGED}))`;
// D1 (owner, 2026-12-31). The first request of a month whose cost stays unknown keeps its 99 baht and the AI goes on; the
// second one stops the AI for the whole shop. Dearer than expected, or a model that is not approved, stops it at once. An
// answer with neither a model name nor a cost is an unknown cost. A cost that cannot be written leaves the job RESERVED,
// which stops the AI by itself. Only the owner opens it again, by correcting ai_month_thb and emptying ai_hold.
const sameMonth = `${empty(`${CONFIG}.ai_month`)} = ${MONTH}`;
const ITEMS_NOW = lost(`if(${sameMonth}; ${empty(`${CONFIG}.ai_items`)}; "")`); // this month's requests, before this one
const UNKNOWN_BEFORE = `(${times(ITEMS_NOW, ":UNKNOWN|")} + ${times(ITEMS_NOW, ":LOST|")})`;
const NOT_APPROVED = `(${byModel(() => "false", "true")}) & ((${empty("31.body.model")} != "") | (${COST} > 0))`;
const again = (unknown) => `if((${unknown}) & (${UNKNOWN_BEFORE} > 0); "ยืนยันต้นทุนจริงไม่ได้ซ้ำในเดือนเดียวกัน ต้องตรวจยอดที่ OpenRouter ก่อนใช้ต่อ"; "OK")`;
// answered: is there an answer to read the cost from? The result is the reason to stop, or "OK"
const STOP_FOR = (answered) => answered ? `if(if(${KNOWN}; ${BOOKED_THB}; ${CHARGED}) > ${AI_EXPECTED_THB}; "ต้นทุนจริงสูงกว่ายอดที่คาดไว้ ต้องตรวจราคาก่อนใช้ต่อ"; if(${NOT_APPROVED}; "โมเดลที่ตอบไม่อยู่ในรายการราคาที่อนุมัติ"; ${again(`${KNOWN} = false`)}))` : again("true");
// what staff read about it; nothing when the cost is known and as expected
const COST_NEWS = (answered, lead = "") => { const first = `${lead}"[ไม่รู้ต้นทุน AI ครั้งแรกของเดือน กันเงิน ${AI_RESERVE_THB} บาทไว้ กรุณาตรวจยอดที่ OpenRouter ถ้าเกิดอีกในเดือนนี้จะหยุดใช้ AI ทั้งร้าน]"`; return `if(${STOP_FOR(answered)} = "OK"; ${answered ? `if(${KNOWN}; ""; ${first})` : first}; ${lead}"[หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจช่อง ai_hold]")`; };
const COST_NOTE = (answered) => e(COST_NEWS(answered, "newline + ")); // as one more line of a message
const ledger = (id, at, label, data, more, onError, key = "precious_ai", problem = "ปิดยอดจอง AI ไม่สำเร็จ ระบบหยุดใช้ AI จนกว่าเจ้าของจะตรวจ (ช่อง ai_hold)") => {
  add({ id, module: "datastore:UpdateRecord", label, ...at, config: { parameters: { datastore: "__DS_CONFIG__" }, mapper: { key, upsert: false, data: { ...data, ...more } } } });
  if (onError) useIds([id + 1], () => failAlert(id, onError, `[PRECIOUS AI] ${problem}\nรายการ: {{3.item_id}}\nคำขอ: {{6.request_id}}\nPSID: ${e(SENDER)}`));
  return id;
};
const booked = (thb) => ({ ai_month_thb: e(satang(`${usedThb} + ${thb}`)), ai_month_left_thb: e(satang(`${limitThb} - ${usedThb} - ${thb}`)) });
// the requests of this month and the month before, each as |item:request:status|. A new entry replaces nothing.
const claims = (status) => `${e(ITEMS_NOW)}|{{3.item_id}}:{{6.request_id}}:${status}|`;
// answered: is there an answer to read the cost from?
// Read once more first: only the request that is still the open one may close it. One that comes back late finds another
// request there, or its own closed, and writes nothing (the key "-" does not exist); staff are told.
const settle = (id, after, status, answered = true) => { const open = readAgain({ label: "อ่านงาน AI อีกครั้งก่อนปิด", ...(typeof after === "object" ? after : { follows: after }) }, "CONFIG", "precious_ai"), OWN = `(${empty(`${open}.ai_job_request`)} = 6.request_id) & (${empty(`${open}.ai_job_status`)} = "RESERVED")`; return ledger(id, { follows: open }, `ปิดยอดจอง AI: ${status}`, {
  ai_job_status: status, ai_job_actual_thb: answered ? e(`if(${KNOWN}; ${BOOKED_THB}; 0)`) : 0, ai_items: claims(answered ? e(`if(${KNOWN}; "${status}"; "UNKNOWN")`) : "UNKNOWN"), // 0 = not known
  ai_hold: e(holdWith(`${open}.ai_hold`, STOP_FOR(answered))), // as it stands now, not as it was when the run began
}, booked(answered ? BOOKED_THB : String(AI_RESERVE_THB)), "Resume", e(`if(${OWN}; "precious_ai"; "-")`), e(`if(${OWN}; "ปิดยอดจอง AI ไม่สำเร็จ ระบบหยุดใช้ AI จนกว่าเจ้าของจะตรวจ (ช่อง ai_hold)"; "ไม่ได้ปิดยอดจอง AI เพราะงานที่เปิดอยู่ไม่ใช่คำขอนี้แล้ว หรืออ่านงานไม่ได้ จึงไม่เขียนทับ กรุณาตรวจยอดที่ OpenRouter")`)); };
const CLAIMS = `(${empty(`${CONFIG}.ai_items`)} + ${empty(`${CONFIG}.ai_items_prev`)})`;
const claimMark = `("|" + ${empty("3.item_id")} + ":")`;
const CLAIMED = `if(contains(${CLAIMS}; ${claimMark}); "true"; "false")`;
const CLAIM = `split(first(split(last(split(${CLAIMS}; ${claimMark})); "|")); ":")`; // [request, status]
const AI_STOP = firstProblem([
  [`(${limitDay} <= 0) | (${limitMonth} <= 0) | (${limitThb} <= 0)`, "ยังไม่ได้ตั้งวงเงิน AI หรือปิดการใช้ AI ไว้"],
  [`(${usedDay} < 0) | (${usedMonth} < 0) | (${usedThb} < 0) | ((${usedMonth} > 0) & (${usedThb} <= 0))`, "ตัวนับการใช้ AI ผิดปกติ"],
  [`${empty(`${CONFIG}.ai_job_status`)} = "RESERVED"`, "มีงาน AI ก่อนหน้าที่ยังไม่จบหรือไม่รู้ผล"],
  [`(${empty(`${CONFIG}.ai_hold`)} != "") & (${empty(`${CONFIG}.ai_hold`)} != "OK")`, "หยุดใช้ AI ไว้จนกว่าเจ้าของจะตรวจ (ช่อง ai_hold)"],
  [`${usedDay} >= ${limitDay}`, "ใช้ AI ครบจำนวนต่อวันแล้ว"],
  [`${usedMonth} >= ${limitMonth}`, "ใช้ AI ครบจำนวนต่อเดือนแล้ว"],
  [`(${usedThb} + ${AI_RESERVE_THB}) > ${limitThb}`, "วงเงิน AI ของเดือนนี้เหลือไม่พอสำหรับรายการถัดไป"],
]);
const readyForAi = [...waiting("waiting_weight"), is("6.wants_human", "false"), ...goodWeight, not(empty("3.item_id"), "")];
useIds([303, 304, 305, 306, 307], () => handover(300, route(7, 5, "ครบข้อมูล แต่เกินวงเงิน AI", [[...readyForAi, is(CLAIMED, "false"), not(AI_STOP, "")]]), `${e(AI_STOP)} (ไม่ได้เรียก AI)`));

// the AI was already asked about this item, but the run never got to the end: go on from what was stored, never ask again
const OLD = 330;
useIds([338], () => getRecord({ id: OLD, label: "ผลเดิมของรายการที่ค้าง", ...route(7, 6, "รายการนี้เคยเรียก AI แล้ว", [[...readyForAi, is(CLAIMED, "true")]]) }, "HISTORY", "{{3.item_id}}"));
// the stored result counts only if it came from the very request that the list names
const OLD_OK = `(${empty(`${OLD}.item_id`)} = 3.item_id) & (${empty(`${OLD}.request_id`)} != "") & (${empty(`${OLD}.request_id`)} = get(${CLAIM}; 1))`;
const old = (f) => e(`if(${OLD_OK}; ifempty(${OLD}.${f}; "-"); "-")`);
useIds([374, 375, 376, 377, 378], () => handover(331, { follows: OLD }, `${e(`if(${OLD_OK}; "ทำต่อจากผลเดิม ไม่ได้เรียก AI ซ้ำ"; "เคยเรียก AI แล้วแต่ไม่มีผลที่ตรงกับคำขอนั้น จึงไม่เรียกซ้ำ กรุณาประเมินเอง")`)}
คำขอเดิม: ${e(`get(${CLAIM}; 1)`)} | สถานะการเรียก AI: ${e(`replace(get(${CLAIM}; 2); "RESERVED"; "LOST")`)}
ผลเดิม: ${old("appraisal_status")} | โลหะ ${old("metal_type")} | เกรด ${old("purity_grade")} | น้ำหนักที่ใช้ ${old("weight_grams")} | ราคาประเมินภายใน ห้ามส่งลูกค้า ${old("ai_estimate_thb")}`));

// fresh photo analysis. The webhook needs no answer of its own here: with sequential processing Make has already
// answered 200 when the event joined the queue.
const visionFailed = (id, first, job, answered, why = "") => failed(id, first, `วิเคราะห์ภาพไม่สำเร็จ${why}`, {}, undefined, undefined, (at) => settle(job, at, "FAILED", answered), COST_NOTE(answered));
// for the two ways without a report to staff: they are told on an arm of its own, and the customer's answer goes on behind it
const costNotice = (job) => costIds(() => {
  const [gate, told] = [nextId(), nextId()]; add({ id: gate, module: "builtin:BasicRouter", label: "ต้องแจ้งเรื่องต้นทุนไหม", follows: job });
  staff({ id: told, label: "แจ้งเรื่องต้นทุน AI", ...route(gate, 0, "ไม่รู้ต้นทุน หรือหยุดใช้ AI", [[not(COST_NEWS(true), "")]]) }, `[PRECIOUS AI] ต้นทุน AI ต้องให้เจ้าของตรวจ\n${e(COST_NEWS(true))}\nรายการ: {{3.item_id}}\nคำขอ: {{6.request_id}}\nPSID: ${e(SENDER)}`);
  return { parent: { moduleId: gate, kind: "route", index: 1 } };
});
// reserved before the request; not reserved = not sent. The item is written into the list in the same step, so a
// retry, a repeated message or a restart can neither send it again nor count it twice.
// First the turn itself: a record that can be created only once. Two runs side by side (sequential processing off) read
// the same counter and want the same turn, so the second one fails here and sends nothing.
// The turn is never released: it is over when the counter moves on. A run that broke off before that left it behind, so it
// carries an end (LEASE_SEC, longer than any run lives). After that end one run may take the turn over, again with a record
// that can be created only once, and one more for each LEASE_SEC after that: a turn can never stay blocked.
const TURN = lateIds(() => {
  const turn = nextId(), key = `ai_lock:${e(MONTH)}:${e(`${usedMonth} + 1`)}`, busy = `มีงาน AI อื่นใช้ลำดับนี้อยู่ หรือสถานะไม่แน่นอน จึงไม่เรียก AI (ล็อก ${key})`;
  const take = (at, key) => putRecord(at, "STATE", key, { record_key: key, page_id: e(PAGE), status: "ai_lock", item_id: "{{3.item_id}}", request_id: "{{6.request_id}}", expires_ts: e(`${NOW} + ${LEASE_SEC}`), created_at: "{{now}}" }, false);
  take({ id: turn, label: "จองลำดับ AI (สร้างได้ครั้งเดียว)", ...route(7, 3, "น้ำหนักถูกต้อง และอยู่ในวงเงิน AI", [[...readyForAi, is(CLAIMED, "false"), is(AI_STOP, "")]]) }, key);
  const first = late; late += 4;
  const [gate, left] = raceIds(() => {
    const [look, gate, again, on] = Array.from({ length: 4 }, () => nextId()), left = `(${empty(`${look}.record_key`)} != "") & (${zero(`${look}.expires_ts`)} < ${NOW})`;
    getRecord({ id: look, label: "ลำดับนี้ถูกจองไว้ตั้งแต่เมื่อไร", parent: { moduleId: turn, kind: "errorHandler" } }, "STATE", key);
    add({ id: gate, module: "builtin:BasicRouter", label: "ล็อกค้าง หรือกำลังใช้อยู่", follows: look });
    take({ id: again, label: "รับช่วงล็อกที่ค้าง (สร้างได้ครั้งเดียว)", ...route(gate, 0, "ล็อกเก่าเกินอายุ", [[is(`if(${left}; "true"; "false")`, "true")]]) }, `${key}+${e(`ceil((${NOW} - ${zero(`${look}.expires_ts`)}) / ${LEASE_SEC})`)}`);
    add({ id: on, module: "builtin:Resume", follows: again, config: { mapper: {} } });
    const lost = nextId(); [nextId(), nextId(), nextId()]; failed(again, lost, busy);
    return [gate, left];
  });
  handover(first, route(gate, 1, "ล็อกยังไม่หมดอายุ หรืออ่านไม่ได้", [[is(`if(${left}; "true"; "false")`, "false")]]), busy);
  add({ id: first + 3, module: "builtin:Ignore", follows: first + 2 });
  return turn;
});
// A run past its time books nothing and asks nothing: its turn may have gone to another. Checked here in plain sight, and
// once more in the key of the booking ("-" does not exist) for the one step in between. The late arm comes first: Make looks
// at an arm's filter when the arm before it is over, and a run that was in time then may be late by the end of its work.
const TOO_LATE = `(${NOW} - 6.started) > ${RUN_MAX_SEC}`;
const IN_TIME = raceIds(() => {
  const gate = nextId(), late = nextId(); add({ id: gate, module: "builtin:BasicRouter", label: "รอบนี้ยังอยู่ในเวลาไหม", follows: TURN }); [nextId(), nextId()];
  handover(late, route(gate, 0, "รอบนี้เกินเวลาแล้ว", [[is(`if(${TOO_LATE}; "true"; "false")`, "true")]]), "จองวงเงิน AI ไม่สำเร็จ จึงไม่เรียก AI (รอบทำงานนี้เกินเวลา)");
  return gate;
});
ledger(290, route(IN_TIME, 1, "ยังอยู่ในเวลา", [[is(`if(${TOO_LATE}; "true"; "false")`, "false")]]), "จองวงเงินและจองรายการก่อนเรียก AI", {
  ai_day: e(DAY), ai_day_count: e(`${usedDay} + 1`), ai_month: e(MONTH), ai_month_count: e(`${usedMonth} + 1`),
  ai_items: claims("RESERVED"), ai_items_prev: e(lost(`if(${sameMonth}; ${empty(`${CONFIG}.ai_items_prev`)}; ${empty(`${CONFIG}.ai_items`)})`)),
  ai_job_item: "{{3.item_id}}", ai_job_request: "{{6.request_id}}", ai_job_psid: e(SENDER), ai_job_status: "RESERVED", ai_job_at: e(NOW), ai_job_reserved_thb: AI_RESERVE_THB, ai_job_actual_thb: 0,
}, booked(AI_RESERVE_THB), undefined, e(`if(${TOO_LATE}; "-"; "precious_ai")`));
useIds([295, 296, 297, 298, 299], () => failed(290, 291, "จองวงเงิน AI ไม่สำเร็จ จึงไม่เรียก AI"));
add({ id: 31, module: "open-router:makeAnApiCall", label: `Vision AI (${MODELS[0]}, prompt ${PROMPT_VERSION})`, follows: 290, config: { parameters: { __IMTCONN__: "__OPENROUTER_CONNECTION_ID__" }, mapper: { url: "/v1/chat/completions", method: "POST", headers: [{ key: "Content-Type", value: "application/json" }], body: vision } } });
visionFailed(31, 80, 364, false, " และยืนยันต้นทุนไม่ได้"); // no answer: it may still be billed
add({ id: 32, module: "json:ParseJSON", label: "อ่านผล JSON", follows: 31, config: { mapper: { json: e(`ifempty(31.body.choices[1].message.content; "invalid")`) } } });
visionFailed(32, 84, 366, true);
add({ id: 33, module: "builtin:BasicRouter", label: "ข้อมูลพอไหม", follows: 32 });
const needInfo = `if((${empty("32.visual_condition")} != "blurry") & (((${stampGrade("32.visible_stamp")} = "") & (${empty("6.d_grade")} = "")) | ((ifempty(32.metal_type; "unknown") = "unknown") & (${empty("6.d_metal")} = ""))); "true"; "false")`;
// settled first: a message that cannot be sent must not leave a known cost open
settle(368, route(33, 0, "ยังไม่ทราบชนิดหรือความบริสุทธิ์", [[is(needInfo, "true")]]), "DONE");
customer({ id: 34, label: "ถามชนิดและความบริสุทธิ์", ...costNotice(368) }, "ยังอ่านตราประทับจากรูปไม่ได้ค่ะ รบกวนแจ้งชนิดโลหะและตราประทับหรือเปอร์เซ็นต์นะคะ เช่น ทอง 18K หรือ เงินแท้ 925\nถ้าไม่ทราบ พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
patchState({ id: 35, label: "เก็บผลวิเคราะห์ ไม่เรียก AI ซ้ำ", follows: 34 }, {
  status: "waiting_purity", weight_grams: "{{6.weight}}", declared_metal: "{{6.d_metal}}", declared_grade: "{{6.d_grade}}", declared_doubt: "{{6.doubt}}",
  v_object: e(`substring(${empty("32.object_type")}; 0; 60)`), v_metal: "{{32.metal_type}}", v_stamp: e(`substring(${empty("32.visible_stamp")}; 0; 40)`), v_condition: "{{32.visual_condition}}", v_confidence: "{{32.confidence}}", v_metal_confidence: "{{32.metal_confidence}}",
  v_flags: e(`join(32.uncertainties; ",")`), v_notes: e(`substring(join(32.condition_notes; ", "); 0; 160)`), v_checks: e(`substring(join(32.check_points; ", "); 0; 160)`),
  v_grade_read: e(`substring(${empty("32.purity_grade")}; 0; 20)`), v_est_grade: e(empty("32.purity_estimate.grade")), v_est_confidence: e(empty("32.purity_estimate.confidence")), v_est_basis: e(`substring(${empty("32.purity_estimate.basis")}; 0; 120)`),
  request_id: "{{6.request_id}}", ai_model: e(`substring(${empty("31.body.model")}; 0; 60)`), ai_tokens_in: e(zero("31.body.usage.prompt_tokens")), ai_tokens_out: e(zero("31.body.usage.completion_tokens")), expires_ts: e(`${NOW} + ${SESSION_SEC}`),
});
pipeline(40, route(33, 1, "ข้อมูลพอ", [[is(needInfo, "false")]]),
  { object: "32.object_type", metal: "32.metal_type", stamp: "32.visible_stamp", condition: "32.visual_condition", confidence: "32.confidence", metalConfidence: "32.metal_confidence", flags: `join(32.uncertainties; ",")`,
    gradeRead: "32.purity_grade", estGrade: "32.purity_estimate.grade", estConfidence: "32.purity_estimate.confidence", estBasis: "32.purity_estimate.basis", notes: `join(32.condition_notes; ", ")`, checks: `join(32.check_points; ", ")`,
    model: "31.body.model", tokensIn: "31.body.usage.prompt_tokens", tokensOut: "31.body.usage.completion_tokens", request: "6.request_id" }, "6.weight",
  (id, arm) => {
    if (arm === 0) return settle(360, id, "DONE"); // a report that cannot be sent is kept, and the run goes on
    const { parent, filter } = modules.find((m) => m.id === id); settle(362, { parent, filter }, "DONE"); goesAfter(id, { ...costNotice(362), filter }); return id; // closed before the price goes out; the price keeps its own lock
  });
// customer answered metal/purity: reuse the saved analysis
pipeline(60, route(7, 4, "ตอบชนิด/ความบริสุทธิ์แล้ว", [waiting("waiting_purity")]),
  { object: "3.v_object", metal: "3.v_metal", stamp: "3.v_stamp", condition: "3.v_condition", confidence: "3.v_confidence", metalConfidence: "3.v_metal_confidence", flags: empty("3.v_flags"),
    gradeRead: "3.v_grade_read", estGrade: "3.v_est_grade", estConfidence: "3.v_est_confidence", estBasis: "3.v_est_basis", notes: "3.v_notes", checks: "3.v_checks",
    model: "3.ai_model", tokensIn: "3.ai_tokens_in", tokensOut: "3.ai_tokens_out", request: "3.request_id" }, "3.weight_grams");

// ==== 5. questions about selling gold (only when no item is open or waiting for staff)
// The message is written down before the answer goes out, so the same message delivered again finds it in last_mid or
// seen_mids and stops at "fresh". Nothing else is written: an item that another run opens, or that staff are still working on,
// must survive a question. A save that fails is reported, and the question is answered all the same.
const ASKED_MARK = 288;
add({ id: ASKED_MARK, module: "datastore:UpdateRecord", label: "บันทึก last_mid (กันซ้ำ) ก่อนตอบคำถามทอง", ...route(5, 5, "คำถามรับซื้อทอง", [[...askedOnce, is(image(1), ""), not(TEXT, ""), not(status, "waiting_weight"), not(status, "waiting_purity"), cond(e(zero("3.expires_ts")), "number:less", e(NOW)), is(ASKED, "true")]]), config: { parameters: { datastore: "__DS_STATE__" }, mapper: { key: e(SENDER), upsert: true, data: { record_key: e(SENDER), page_id: e(PAGE), last_mid: e(MID), seen_mids: seenNow(3), created_at: e("ifempty(3.created_at; now)") } } } });
latestIds(() => useIds([289], () => failAlert(ASKED_MARK, "Resume", `[PRECIOUS AI] บันทึกข้อความล่าสุดไม่สำเร็จ บอทตอบคำถามรับซื้อทองตามปกติ แต่อาจตอบซ้ำถ้า Meta ส่งข้อความเดิมมาอีก\nPSID: ${e(SENDER)}`)));
useIds([268, 272, 273], () => customer({ id: 264, label: "ตอบคำถามรับซื้อทอง (ข้อความคงที่)", follows: ASKED_MARK }, e(ANSWER)));

// ==== 6. staff pressed the approve button in Telegram
const [ITEM, PRICE, HIST] = [265, 269, 318];
const DATA = empty(`${EVENT}.callback_query.data`);
const WHO = `get(split(${DATA}; ":"); 2)`;
useIds([270], () => getRecord({ id: ITEM, label: "อ่านรายการที่รออนุมัติ", ...route(2, 5, "ปุ่มอนุมัติจากกลุ่มพนักงาน", [[...GENUINE.telegram, is(empty(`${EVENT}.callback_query.message.chat.id`), "__STAFF_CHAT_ID__"), is(`first(split(${DATA}; ":"))`, "ok")]]) }, "STATE", e(WHO)));
useIds([275], () => getRecord({ id: PRICE, label: "ตรวจราคาอีกครั้งก่อนส่ง", follows: ITEM }, "PRICING", `{{${ITEM}.offer_metal}}:{{${ITEM}.offer_grade}}`));
useIds([319], () => getRecord({ id: HIST, label: "อ่านประวัติของรายการนี้", follows: PRICE }, "HISTORY", `{{${ITEM}.item_id}}`));
// who pressed: the numeric Telegram id, sent by Telegram itself behind the secret token, against the owner's list.
// Names and usernames are never read. An empty list means nobody can approve.
const PRESSER = empty(`${EVENT}.callback_query.from.id`);
const NOT_APPROVER = `(${PRESSER} = "") | (${chain(PRESSER, [..."0123456789"])} != "") | (contains(${fmt(",@list,", { list: `replace(${empty(`${CONFIG}.approver_ids`)}; " "; "")` })}; ${fmt(",@id,", { id: PRESSER })}) = false)`;
// every price rule again on the record as it is now; the first true line refuses
const NOW_PRICE = priceRules(PRICE, empty(`${ITEM}.offer_metal`), empty(`${ITEM}.offer_grade`));
const NOW_FEE = policyRules(CONFIG);
const PRESSED = `(contains(${empty(`${HIST}.offer_snapshot`)}; "v1|" + get(split(${DATA}; ":"); 3) + "|"))`;
const REFUSED = firstProblem([
  [NOT_APPROVER, "ผู้กดปุ่มไม่มีสิทธิ์อนุมัติ"],
  // this very offer was approved before, or its approval broke off half way: say how far it got
  [`${PRESSED} & (${empty(`${ITEM}.status`)} = "done") & (${empty(`${HIST}.decision`)} = "APPROVED") & (${empty(`${HIST}.delivery`)} = "send_failed")`, "ครั้งก่อน Messenger ปฏิเสธการส่ง ราคาไม่ถึงลูกค้า ระบบไม่ส่งซ้ำ"],
  [`${PRESSED} & (${empty(`${ITEM}.status`)} = "done") & (${empty(`${HIST}.decision`)} = "APPROVED") & (${empty(`${HIST}.delivery`)} != "staff_approved")`, `การกดครั้งนี้ไม่ส่งซ้ำ ผลครั้งก่อน: ${UNSURE}`],
  [`${PRESSED} & (${empty(`${ITEM}.status`)} = "done") & (${empty(`${HIST}.decision`)} = "")`, "รายการถูกปิดแล้ว แต่การอนุมัติหยุดกลางทาง ราคายังไม่ถูกส่ง"],
  [`(${empty(`${ITEM}.status`)} != "awaiting_approval") | (${empty(`${ITEM}.offer_id`)} != get(split(${DATA}; ":"); 3))`, "รายการนี้ปิดแล้วหรือมีรายการใหม่แทน"],
  // staff wrote to this customer after the photo came, perhaps while the AI was still at work
  [`(${zero(`${ITEM}.human_until_ts`)} > 0) & (((${zero(`${ITEM}.human_until_ts`)} - ${HUMAN_PAUSE_SEC}) * 1000) >= ${zero(`${ITEM}.item_ts`)})`, "พนักงานตอบลูกค้ารายนี้เองแล้ว"],
  [`${zero(`${ITEM}.expires_ts`)} < ${NOW}`, "เกินเวลาอนุมัติ 2 ชั่วโมง"],
  [`${empty(`${ITEM}.purity_status`)} != "CONFIRMED"`, "ยังไม่ยืนยันความบริสุทธิ์ (UNCONFIRMED)"],
  [`length(${empty(`${CONFIG}.approval_seal_secret`)}) < 32`, "ยังไม่ได้ตั้งกุญแจผนึกข้อมูลอนุมัติ"],
  [`(${empty(`${ITEM}.offer_hash`)} = "") | (${seal(empty(`${ITEM}.offer_snapshot`))} != ${empty(`${ITEM}.offer_hash`)})`, "ข้อมูลของรายการถูกแก้หลังออกรายงาน"],
  [`${empty(`${HIST}.item_id`)} = ""`, "ไม่พบประวัติของรายการนี้"],
  [`(${empty(`${HIST}.decision`)} != "") | (${empty(`${HIST}.approval_hash`)} != "")`, "รายการนี้มีผลอนุมัติแล้ว"],
  [[["item_id", "item_id"], ["request_id", "request_id"], ["offer_hash", "offer_hash"], ["offer_snapshot", "offer_snapshot"], ["psid", null], ["weight_grams", "offer_weight"], ["metal_type", "offer_metal"], ["purity_grade", "offer_grade"], ["estimated_value", "offer_amount"], ["purity_status", "purity_status"]].map(([h, i]) => `(${empty(`${HIST}.${h}`)} != ${i ? empty(`${ITEM}.${i}`) : WHO})`).join(" | "), "ประวัติของรายการไม่ตรงกับข้อมูลที่ออกรายงาน"],
  ...NOW_PRICE.problems,
  ...NOW_FEE.problems,
  [`${NOW_PRICE.num("buy_price_per_gram")} != ${zero(`${ITEM}.offer_price`)}`, "ราคารับซื้อถูกแก้หลังออกรายงาน"],
]);
// a price that is still valid but was edited after the report is refused too
const SAME_RECORD = [NOW_PRICE.record, `{{${ITEM}.offer_price_record}}`];
// the sealed text rebuilt from what is about to be used: the item, today's price record and today's deductions
const SAME_EDITION = [snapshot({ offer_id: `{{${ITEM}.offer_id}}`, item_id: `{{${ITEM}.item_id}}`, request_id: `{{${ITEM}.request_id}}`, psid: e(WHO), page_id: `{{${ITEM}.page_id}}`, metal: `{{${ITEM}.offer_metal}}`, grade: `{{${ITEM}.offer_grade}}`, purity_source: `{{${ITEM}.offer_source}}`, purity_status: `{{${ITEM}.purity_status}}`, weight_grams: `{{${ITEM}.offer_weight}}`, amount: `{{${ITEM}.offer_amount}}` },
  NOW_PRICE.record, NOW_FEE.record, `{{${ITEM}.offer_text}}`), `{{${ITEM}.offer_snapshot}}`];
add({ id: 274, module: "builtin:BasicRouter", label: "อนุมัติได้ไหม", follows: HIST });
// closed before sending: a second press can never send the price twice
useIds([279], () => saveState({ id: 276, label: "ปิดรายการก่อนส่ง (กันส่งซ้ำ)", ...route(274, 0, "อนุมัติได้", [[is(REFUSED, ""), cond(SAME_RECORD[0], "text:equal", SAME_RECORD[1]), cond(SAME_EDITION[0], "text:equal", SAME_EDITION[1])]]) }, { status: "done", item_id: `{{${ITEM}.item_id}}`, page_id: `{{${ITEM}.page_id}}`, last_mid: `{{${ITEM}.last_mid}}`, seen_mids: `{{${ITEM}.seen_mids}}` }, QUOTA_FIELDS, WHO, ITEM, "ไม่ได้ส่งราคา: ปิดรายการไม่สำเร็จ กรุณาตอบเองในกล่องข้อความเพจ"));
// locked before sending: an approval that could not be recorded sends nothing
const history = (at, data) => add({ module: "datastore:UpdateRecord", ...at, config: { parameters: { datastore: "__DS_HISTORY__" }, mapper: { key: `{{${ITEM}.item_id}}`, upsert: false, data } } });
// One record per offer, which can be created only once: of two presses that both found the item open, one goes on.
const SEND_ONCE = raceIds(() => {
  const [once, tell, end] = [nextId(), nextId(), nextId()], key = `price_sent:{{${ITEM}.offer_id}}`;
  putRecord({ id: once, label: "จองสิทธิ์ส่งราคา (หนึ่งข้อเสนอ หนึ่งครั้ง)", follows: 276 }, "STATE", key, { record_key: key, page_id: `{{${ITEM}.page_id}}`, status: "price_claim", item_id: `{{${ITEM}.item_id}}`, request_id: `{{${ITEM}.request_id}}`, expires_ts: 0, created_at: "{{now}}" }, false);
  staff({ id: tell, label: "แจ้งว่าไม่ส่งราคาซ้ำ", parent: { moduleId: once, kind: "errorHandler" } }, `[PRECIOUS AI] ไม่ได้ส่งราคาจากการกดครั้งนี้: มีการกดอนุมัติรายการนี้พร้อมกัน หรือจองสิทธิ์ส่งไม่สำเร็จ\nรายการ: {{${ITEM}.item_id}}\nPSID: ${e(WHO)}\nถ้าไม่มีข้อความยืนยันจากการกดอีกครั้ง กรุณาตรวจในกล่องข้อความเพจก่อนส่งเอง`);
  add({ id: end, module: "builtin:Ignore", follows: tell });
  return once;
});
history({ id: 281, label: "ล็อกฉบับที่อนุมัติ และผู้อนุมัติ", follows: SEND_ONCE }, {
  delivery: "sending", // approved is not sent: only a confirmed send changes this to staff_approved
  decision: "APPROVED", approved_by: e(PRESSER), approved_at: "{{now}}", approved_offer_id: `{{${ITEM}.offer_id}}`,
  approval_hash: e(seal(fmt("@offer|APPROVED|@who", { offer: `${ITEM}.offer_hash`, who: PRESSER }))), // checked by seal.mjs
});
useIds([321, 323], () => {
  staff({ id: 320, label: "แจ้งว่าบันทึกอนุมัติไม่ได้", parent: { moduleId: 281, kind: "errorHandler" } }, `[PRECIOUS AI] ไม่ได้ส่งราคา: บันทึกการอนุมัติไม่สำเร็จ\nรายการ: {{${ITEM}.item_id}}\nPSID: ${e(WHO)}\nกรุณาตอบเองในกล่องข้อความเพจ`);
  add({ id: 322, module: "builtin:Ignore", follows: 320 });
});
useIds([282, 285, 286], () => customer({ id: 278, label: "ส่งราคาที่พนักงานอนุมัติ", follows: 281 }, `{{${ITEM}.offer_text}}`, WHO, (last) => lateIds(() => {
  const id = nextId(); history({ id, label: "บันทึกว่ายืนยันการส่งไม่ได้", follows: last }, { delivery: "send_unconfirmed" }); handler(id, "Resume"); return id;
}), UNSURE, { stopOnHttpError: false })); // a refusal must come back as an answer: only a lost answer counts as an error
// Messenger says no before it sends in these cases (its list of error codes, read on 2026-12-29): 10 not allowed or
// outside the window, 100 wrong recipient or parameter, 190 token, 200 permission, 551 the customer cannot be reached.
// Every other code, 1 and 2 above all, can come with a message that did arrive.
const REFUSAL_CODES = [10, 100, 190, 200, 551];
const SEND_CODE = empty("278.data.error.code");
const SENT = `(${empty("278.data.message_id")} != "")`; // Messenger names the message it accepted
const NOT_SENT = `((${SENT}) = false) & (switch(${SEND_CODE}; ${REFUSAL_CODES.map((c) => `"${c}"; "yes"`).join("; ")}; "no") = "yes")`;
const RESULT = e(`if(${SENT}; "ส่งราคาให้ลูกค้าแล้ว"; if(${NOT_SENT}; "Messenger ปฏิเสธการส่ง ราคาไม่ถึงลูกค้า (รหัส " + ${SEND_CODE} + ") กรุณาตอบเองในกล่องข้อความเพจ"; "${UNSURE}"))`);
history({ id: 324, label: "บันทึกผลการส่ง", follows: 278 }, { delivery: e(`if(${SENT}; "staff_approved"; if(${NOT_SENT}; "send_failed"; "send_unconfirmed"))`) });
useIds([284], () => failAlert(324, "Ignore", `[PRECIOUS AI] ${RESULT}\nแต่บันทึกผลการส่งลงประวัติไม่สำเร็จ (ประวัติยังเป็น sending)\nรายการ: {{${ITEM}.item_id}}\nPSID: ${e(WHO)}`));
useIds([287], () => staff({ id: 283, label: "แจ้งผลการส่ง", follows: 324 }, `[PRECIOUS AI] ${RESULT}\nรายการ: {{${ITEM}.item_id}}\nPSID: ${e(WHO)}`));
useIds([280], () => staff({ id: 277, label: "แจ้งว่าอนุมัติไม่ได้", ...route(274, 1, "อนุมัติไม่ได้", [[not(REFUSED, "")], [cond(SAME_RECORD[0], "text:notequal", SAME_RECORD[1])], [cond(SAME_EDITION[0], "text:notequal", SAME_EDITION[1])]]) }, `[PRECIOUS AI] ไม่ได้ส่งราคา: ${e(`ifempty(${REFUSED}; "ข้อมูลราคาหรือส่วนหักถูกแก้หลังออกรายงาน")`)}\nรายการ: ${e(`ifempty(${ITEM}.item_id; "ไม่มี")`)}\nPSID: ${e(WHO)}\nผู้กด (Telegram ID): ${e(PRESSER)}\nกรุณาตรวจและตอบเองในกล่องข้อความเพจ`));

// Make wants the arms of a router numbered 0, 1, 2 ... without gaps. The numbers above only say what comes before what.
const arms = modules.filter((m) => m.parent?.kind === "route");
for (const router of new Set(arms.map((m) => m.parent.moduleId))) arms.filter((m) => m.parent.moduleId === router).sort((x, y) => x.parent.index - y.parent.index).forEach((m, i) => { m.parent = { ...m.parent, index: i }; });

export const scenario = {
  teamId: "__TEAM_ID__",
  name: "[TEST] KAI RICHY - Precious AI (Messenger)",
  autoActivate: false,
  scheduling: { type: "immediately" },
  modules,
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = JSON.stringify(scenario, null, 2) + "\n";
  const settings = JSON.stringify(RUN_SETTINGS, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if (readFileSync(here("scenario.json"), "utf8") !== out) { console.error("scenario.json is out of date: run node build.mjs"); process.exit(1); }
    if (readFileSync(here("run-settings.json"), "utf8") !== settings) { console.error("run-settings.json is out of date: run node build.mjs"); process.exit(1); }
    console.log("scenario.json is up to date");
  } else { writeFileSync(here("run-settings.json"), settings); writeFileSync(here("scenario.json"), out); console.log(`scenario.json: ${modules.length} modules, ${out.length} bytes`); }
}
