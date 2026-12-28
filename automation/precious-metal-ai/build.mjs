// Builds scenario.json: the arguments for Make's `scenario_create`
// (flat module list). Offline; it never talks to Make, Meta or OpenRouter.
//   node build.mjs          write scenario.json
//   node build.mjs --check  fail if scenario.json is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { FRACTION } from "./pricing.mjs";

const here = (f) => new URL(f, import.meta.url);
export const PROMPT_VERSION = "v2";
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
const PENDING_SEC = 7200; // staff approval window; gold questions stay quiet meanwhile
const MAX_PER_DAY = 5; // new appraisals per customer per 24 h

const prompt = readFileSync(here("vision-prompt.v2.txt"), "utf8").trim();
const schema = JSON.parse(readFileSync(here("vision-schema.json"), "utf8"));

const NOW = `parseNumber(formatDate(now; "X"))`;
const secs = (d) => `parseNumber(formatDate(${d}; "X"))`;

// ---- one set of price rules, used twice: when the item is valued and again when staff press approve
const priceRules = (P, metal, grade) => {
  const num = (f) => zero(`${P}.${f}`);
  const age = `(${NOW} - ${secs(`ifempty(${P}.updated_at; addDays(now; -999))`)})`;
  const [fraction, pure, buy] = [num("purity_fraction"), num("pure_price_per_gram"), num("buy_price_per_gram")];
  const isMock = `contains(upper(${empty(`${P}.price_source`)}); "MOCK")`;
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
const firstProblem = (list) => list.reduceRight((rest, [c, text]) => `if(${c}; "${text}"; ${rest})`, `""`);
const empty = (p) => `ifempty(${p}; "")`;
const zero = (p) => `ifempty(${p}; 0)`;
const e = (x) => `{{${x}}}`;
const cond = (a, o, b) => ({ a, o, b });
const is = (a, b) => cond(e(a), "text:equal", b);
const not = (a, b) => cond(e(a), "text:notequal", b);

// "}}" and "{{" are Make's expression marks: keep them out of literal JSON.
const spaced = (s) => { while (/\}\}|\{\{/.test(s)) s = s.replace(/\}\}/g, "} }").replace(/\{\{/g, "{ {"); return s; };

// ---- authenticity: the webhook passes the raw JSON text (1.value) and the request headers.
// Module 263 reads the secrets, module 266 parses the text only after the check below.
const [CONFIG, EVENT] = [263, 266];
const header = (name) => empty(`first(map(1.__IMTHEADERS__; "value"; "name"; "${name}"))`);
const secretSet = (f) => cond(e(`length(${empty(`${CONFIG}.${f}`)})`), "number:greater", "31"); // an empty key would make a forgeable hash
const GENUINE = {
  meta: [secretSet("meta_app_secret"), is(header("x-hub-signature-256"), `sha256={{sha256(1.value; "hex"; ${CONFIG}.meta_app_secret)}}`)],
  telegram: [secretSet("telegram_webhook_secret"), is(header("x-telegram-bot-api-secret-token"), `{{${CONFIG}.telegram_webhook_secret}}`)],
};

// ---- Messenger event (first messaging entry, same paths as the shop's existing bot)
const ev = (path) => empty(`get(${EVENT}.entry; "1.messaging.1.${path}")`);
const PAGE = empty(`get(${EVENT}.entry; "1.id")`);
const MID = ev("message.mid");
const TEXT = ev("message.text");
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
    max_tokens: 1500,
    provider: { data_collection: "deny", require_parameters: true },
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
const firstMatch = (x, rules, other) =>
  rules.reduceRight((rest, [words, out]) => `if(${words.map((w) => `contains(${x}; "${w}")`).join(" | ")}; "${out}"; ${rest})`, `"${other}"`);
// "grams", "gram" and a trailing "g" all become กรัม ("#" marks the end of the text)
const T = `replace(${chain(`lower(trim(${TEXT})) + "#"`, ["grams", "gram", "g#"], "กรัม")}; "#"; "")`;
const noFiller = (x) => `trim(${chain(x, ["น้ำหนัก", "หนัก", "ประมาณ"])})`;
const weightToken = `if(contains(${T}; "กรัม"); last(split(${noFiller(`first(split(${T}; "กรัม"))`)}; " ")); ${noFiller(T)})`;
const digitsGone = chain(empty("4.w"), [..."0123456789"]);
const PURITY_LIKE = ["9999", "99.99", "999", "99.9", "990", "99", "965", "96.5", "950", "925", "92.5", "916", "91.6", "900", "750", "585", "375"];
const isNumber = `((${digitsGone} = "") | (${digitsGone} = ".")) & (length(${empty("4.w")}) > 0) & (length(${empty("4.w")}) < 9) & (${empty("4.w")} != ".")`;
const bareIsPurity = `(4.has_unit = "false") & (${PURITY_LIKE.map((p) => `(${empty("4.w")} = "${p}")`).join(" | ")})`;
const oneWeight = `(length(split(${T}; "กรัม")) < 3)`;
const typedWeight = `parseNumber(if(${oneWeight} & (${isNumber}) & ((${bareIsPurity}) = false); 4.w; "0"); ".")`;
// the message without its weight, so "925 กรัม" is never read as a 925 stamp
const BEFORE = `trim(first(split(${T}; "กรัม")))`;
const declaredText = `replace(replace(if(${empty("3.status")} = "waiting_purity"; ${T}; if(contains(${T}; "กรัม"); replace(${BEFORE}; last(split(${BEFORE}; " ")); "") + last(split(${T}; "กรัม")); "")); " "; ""); "."; "")`;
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
const add = (m) => (modules.push({ version: 1, config: {}, ...m }), m.id);
let extra = 200;
// Make numbers modules itself, so a change must not shift the ids already in use.
const useIds = (ids, build) => { const keep = extra; extra = null; const real = nextId; let i = 0; nextId = () => ids[i++]; build(); nextId = real; extra = keep; };
let nextId = () => extra++;
const handler = (id, directive) => add({ id: nextId(), module: `builtin:${directive}`, parent: { moduleId: id, kind: "errorHandler" }, config: directive === "Resume" ? { mapper: {} } : {} });
const route = (moduleId, index, name, conditions) => ({ parent: { moduleId, kind: "route", index }, filter: { name, conditions } });
const setVars = (at, vars) => add({ module: "util:SetVariables", ...at, config: { mapper: { variables: Object.entries(vars).map(([name, value]) => ({ name, value })) } } });
const getRecord = (at, store, key) => {
  add({ module: "datastore:GetRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, returnWrapped: false } } });
  handler(at.id, "Resume");
};
const putRecord = (at, store, key, data) => {
  add({ module: "datastore:AddRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, overwrite: true, data } } });
};
const staff = (at, text, more = {}) => {
  add({ module: "telegram:SendReplyMessage", ...at, config: { parameters: { __IMTCONN__: "__STAFF_TELEGRAM_CONNECTION_ID__" }, mapper: { chatId: "__STAFF_CHAT_ID__", text, parseMode: "", disableWebPagePreview: true, ...more } } });
  handler(at.id, "Resume"); // never lose the customer's reply because Telegram is down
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
const customer = (at, text, to = SENDER) => {
  graph(at, { url: `${GRAPH}/me/messages`, method: "post", contentType: "json", inputMethod: "jsonString",
    jsonStringBodyContent: `{"recipient":{"id":"${e(to)}"},"messaging_type":"RESPONSE","message":{"text":"${jsonText(text)}"} }` });
  const a = nextId();
  staff({ id: a, label: "แจ้งพนักงาน: ส่งลูกค้าไม่สำเร็จ", parent: { moduleId: at.id, kind: "errorHandler" } }, `[PRECIOUS AI] ส่งข้อความถึงลูกค้าไม่สำเร็จ กรุณาตอบเองใน Messenger\nPSID: ${e(to)}`);
  add({ id: nextId(), module: "builtin:Ignore", follows: a });
};
const STATE_FIELDS = ["photo_url", "photo_url_2", "photo_url_3", "photo_mid", "attempts", "weight_grams", "declared_metal", "declared_grade", "v_object", "v_metal", "v_stamp", "v_condition", "v_confidence", "v_metal_confidence", "v_flags", "expires_ts", "human_until_ts", "day_ts", "day_count", "created_at"]; // offer_* fields live only until the item is closed
const QUOTA_FIELDS = ["day_ts", "day_count"];
const saveState = (at, over, keep = QUOTA_FIELDS, who = SENDER, from = 3) => {
  putRecord(at, "STATE", e(who), { record_key: e(who), page_id: e(PAGE), status: `{{${from}.status}}`, last_mid: e(MID), ...Object.fromEntries(keep.map((f) => [f, `{{${from}.${f}}}`])), expires_ts: 0, created_at: "{{now}}", ...over });
  handler(at.id, "Ignore");
};

// ==== 1. trigger and entry gate
add({ id: 1, module: "gateway:CustomWebHook", label: "Webhook ใหม่ของ Precious AI", root: "main" });
// Meta's one-time GET check has no body: a body here would be an unsigned message trying to get in
const HANDSHAKE = [is(empty("1.value"), ""), cond(e(empty("1.`hub.challenge`")), "text:notequal", ""), cond(e(empty("1.`hub.verify_token`")), "text:equal", "__VERIFY_TOKEN__")];
// our own bot's echoes stop here, before anything is read
const OWN_ECHO = `if(contains(${empty("1.value")}; "is_echo") & contains(${empty("1.value")}; "app_id") & (contains(${empty("1.value")}; "__PAGE_INBOX_APP_ID__") = false); "true"; "false")`;
useIds([267], () => getRecord({ id: CONFIG, label: "Config: โหมด เพดานราคา และกุญแจตรวจลายเซ็น", follows: 1, filter: { name: "ไม่ใช่ echo ของบอทเอง", conditions: [[is(OWN_ECHO, "false")]] } }, "CONFIG", "precious_ai"));
add({
  id: EVENT, module: "json:ParseJSON", label: "ลายเซ็นถูกต้อง → อ่านข้อความ", follows: CONFIG,
  filter: { name: "ลายเซ็น Meta / กุญแจ Telegram / ยืนยัน Webhook", conditions: [GENUINE.meta, GENUINE.telegram, HANDSHAKE] },
  config: { mapper: { json: e(`ifempty(1.value; "{}")`) } },
});
useIds([271], () => handler(EVENT, "Ignore"));
add({ id: 2, module: "builtin:BasicRouter", label: "ทางเข้า", follows: EVENT });
add({
  id: 10, module: "gateway:WebhookRespond", label: "ยืนยัน Webhook กับ Meta",
  ...route(2, 0, "Meta verify (token ต้องตรง)", [HANDSHAKE]),
  config: { mapper: { status: 200, body: e("1.`hub.challenge`"), headers: [{ key: "Content-Type", value: "text/plain" }] } },
});
const ourPage = is(PAGE, "__PAGE_ID__");
getRecord({
  id: 3, label: "อ่านสถานะสนทนา (key = PSID)",
  ...route(2, 1, "เพจนี้เท่านั้น: รูป/ข้อความลูกค้า หรือพนักงานตอบเอง", [
    [ourPage, is(ECHO, "false"), not(PSID, ""), not(image(1), "")],
    [ourPage, is(ECHO, "false"), not(PSID, ""), not(TEXT, "")],
    [ourPage, is(ECHO, "true"), not(PSID, ""), is(ECHO_APP, "")],
    [ourPage, is(ECHO, "true"), not(PSID, ""), is(ECHO_APP, "__PAGE_INBOX_APP_ID__")],
  ]),
}, "STATE", e(PSID));
add({ id: 5, module: "builtin:BasicRouter", label: "รูป / ข้อความ / พนักงาน", follows: 3 });

const fromCustomer = [is(ECHO, "false"), not(MID, e(`ifempty(3.last_mid; "-")`)), cond(e(zero("3.human_until_ts")), "number:less", e(NOW))];
const status = empty("3.status");
const LIVE_SESSION = `if((${status} = "waiting_weight") & (${zero("3.expires_ts")} > ${NOW}); "true"; "false")`;
const dayOver = `(${NOW} - ${zero("3.day_ts")}) > 86400`;

saveState({ id: 11, label: "พนักงานตอบเอง → บอทพัก 30 นาที", ...route(5, 0, "ข้อความจากพนักงานในกล่องเพจ", [[is(ECHO, "true")]]) },
  { status: "human", human_until_ts: e(`${NOW} + ${HUMAN_PAUSE_SEC}`) }, QUOTA_FIELDS, PSID);

const PLEASE_CHECK = "ขอบคุณค่ะ ทีมงานกำลังตรวจสอบข้อมูล และจะตอบกลับในแชตนี้นะคะ ราคาที่แน่นอนต้องตรวจชิ้นงานจริงที่สาขาค่ะ";
const handover = (id, at, why, over = {}, weight = `if(6.weight > 0; 6.weight; "ไม่มี")`) => {
  staff({ id, label: "ส่งต่อพนักงาน", ...at }, `[PRECIOUS AI] ส่งต่อพนักงาน\nเหตุผล: ${why}\nPSID: ${e(SENDER)}\nน้ำหนักที่แจ้ง: ${e(weight)}\nความพร้อมในการเสนอราคา: NOT_READY\nการส่งราคาให้ลูกค้า: BLOCKED`);
  customer({ id: id + 1, label: "แจ้งลูกค้าว่าส่งต่อ", follows: id }, PLEASE_CHECK);
  saveState({ id: id + 2, label: "ปิดรายการ: ส่งต่อ", follows: id + 1 }, { status: "handover", expires_ts: e(`${NOW} + ${PENDING_SEC}`), ...over });
};

// ==== 2. photos
const hasPhoto = not(image(1), "");
const usedToday = e(`if(${dayOver}; 0; ${zero("3.day_count")})`);
customer({ id: 12, label: "ถามน้ำหนัก ชนิด ความบริสุทธิ์", ...route(5, 1, "รูปใหม่", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:less", String(MAX_PER_DAY))]]) },
  "ได้รับรูปแล้วค่ะ รบกวนแจ้งน้ำหนักเป็นกรัม และถ้าทราบ แจ้งชนิดโลหะกับตราประทับหรือเปอร์เซ็นต์ด้วยนะคะ\nเช่น 5.25 กรัม ทอง 18K\n\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 13, label: "เริ่มรายการใหม่", follows: 12 }, {
  status: "waiting_weight", photo_url: e(image(1)), photo_url_2: e(image(2)), photo_url_3: e(image(3)), photo_mid: e(MID), attempts: 0,
  expires_ts: e(`${NOW} + ${SESSION_SEC}`), 
  day_ts: e(`if(${dayOver}; ${NOW}; ${zero("3.day_ts")})`), day_count: e(`if(${dayOver}; 1; ${zero("3.day_count")} + 1)`),
});
saveState({ id: 14, label: "เพิ่มรูปในรายการเดิม (สูงสุด 3)", ...route(5, 2, "รูปเพิ่มระหว่างรอน้ำหนัก", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "true"), is(empty("3.photo_url_3"), "")]]) }, {
  photo_url_2: e(`if(${empty("3.photo_url_2")} = ""; ${image(1)}; 3.photo_url_2)`),
  photo_url_3: e(`if(${empty("3.photo_url_2")} = ""; ""; ${image(1)})`),
  expires_ts: "{{3.expires_ts}}",
}, STATE_FIELDS);

// over the daily quota: tell staff once, then stay quiet until the day is over
handover(15, route(5, 4, "เกินโควตารายวัน (แจ้งครั้งเดียว)", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:equal", String(MAX_PER_DAY))]]),
  `ลูกค้าส่งรูปเกิน ${MAX_PER_DAY} รายการใน 24 ชั่วโมง`, { day_count: MAX_PER_DAY + 1 }, `"ไม่มี"`);

// ==== 3. text while a session is open
setVars({ id: 4, label: "แยกน้ำหนักจากข้อความ", ...route(5, 3, "ข้อความระหว่างรอข้อมูล", [
  [...fromCustomer, is(image(1), ""), not(TEXT, ""), is(status, "waiting_weight")],
  [...fromCustomer, is(image(1), ""), not(TEXT, ""), is(status, "waiting_purity")],
]) }, {
  w: e(weightToken), has_unit: e(`if(contains(${T}; "กรัม"); "true"; "false")`), compact: e(`replace(${T}; " "; "")`), said: e(declaredText),
});
setVars({ id: 6, label: "ตรวจน้ำหนัก / ข้อมูลที่ลูกค้าแจ้ง", follows: 4 }, {
  weight: e(typedWeight),
  d_metal: e(firstMatch("4.said", METAL_WORDS, "")),
  d_grade: e(firstMatch("4.said", GRADE_WORDS, "")),
  wants_human: e(`if(${HUMAN_WORDS.map((w) => `contains(4.compact; "${w}")`).join(" | ")}; "true"; "false")`),
  doubt: e(`if(${DOUBT_WORDS.map((w) => `contains(4.compact; "${w}")`).join(" | ")}; "true"; "false")`),
  open: e(`if(${zero("3.expires_ts")} > ${NOW}; "true"; "false")`),
  img_mid: IMG_MID, purity_status: PURITY_STATUS, auto_enabled: String(AUTO_APPRAISAL_MODE),
});
add({ id: 7, module: "builtin:BasicRouter", label: "ขั้นตอนถัดไป", follows: 6 });

customer({ id: 20, label: "หมดเวลา", ...route(7, 0, "เกิน 30 นาที", [[is("6.open", "false")]]) }, "รายการนี้หมดเวลาแล้วค่ะ รบกวนส่งรูปอีกครั้งนะคะ");
saveState({ id: 21, label: "ปิดรายการหมดเวลา", follows: 20 }, { status: "expired" });

const waiting = (s) => [is("6.open", "true"), is(status, s)];
const goodWeight = [cond("{{6.weight}}", "number:greater", "0"), cond("{{6.weight}}", "number:less", "2000")];
const badWeight = (rest) => [[...rest, cond("{{6.weight}}", "number:less", "0.001")], [...rest, cond("{{6.weight}}", "number:greater", "1999.999")]];
const firstTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:less", "1")];
customer({ id: 22, label: "ถามน้ำหนักใหม่", ...route(7, 1, "น้ำหนักไม่ถูกต้อง (ครั้งแรก)", badWeight(firstTry)) }, "ขออภัยค่ะ รบกวนแจ้งน้ำหนักเป็นตัวเลขพร้อมหน่วยกรัมนะคะ เช่น 5.25 กรัม\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 23, label: "นับครั้งที่ถามซ้ำ", follows: 22 }, { attempts: 1, expires_ts: e(`${NOW} + ${SESSION_SEC}`) }, STATE_FIELDS);

const secondTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:greater", "0")];
handover(24, route(7, 2, "ขอคุยกับพนักงาน / ไม่ทราบน้ำหนัก / ผิดซ้ำ", [[...waiting("waiting_weight"), is("6.wants_human", "true")], ...badWeight(secondTry)]), "ลูกค้าไม่ทราบน้ำหนัก ขอคุยกับพนักงาน หรือพิมพ์น้ำหนักไม่ถูกต้อง 2 ครั้ง");

// ==== 4. valuation: one pipeline, two sources (fresh vision result / saved one)
const pipeline = (base, at, v, weight) => {
  const [P, C, K] = [base + 1, CONFIG, base + 3];
  const metalSeen = `if(ifempty(${v.metal}; "unknown") = "unknown"; ""; ${v.metal})`;
  const gradeSeen = stampGrade(v.stamp);
  const [dMetal, dGrade] = [`ifempty(6.d_metal; ${empty("3.declared_metal")})`, `ifempty(6.d_grade; ${empty("3.declared_grade")})`];
  const METAL = `ifempty(${metalSeen}; ifempty(${dMetal}; "unknown"))`;
  const GRADE = `ifempty(${gradeSeen}; ifempty(${dGrade}; "none"))`;
  const SOURCE = `if((${gradeSeen} != "") & (${metalSeen} != ""); "stamp"; if((${dMetal} != "") | (${dGrade} != ""); "customer"; "none"))`;
  const CONFLICT = `((${dMetal} != "") & (${dMetal} != ${METAL})) | ((${dGrade} != "") & (${dGrade} != ${GRADE}))`;
  getRecord({ id: P, label: "ราคาโลหะ (metal:grade)", ...at }, "PRICING", `${e(METAL)}:${e(GRADE)}`);
  nextId(); // id of a handler that no longer exists
  const { num, isMock, stale, absurd, problems, record } = priceRules(P, METAL, GRADE);
  const has = (code) => `contains(${v.flags}; "${code}")`;
  const weightOk = `(${zero(weight)} > 0) & (${zero(weight)} < 2000)`;
  const confirmed = `6.purity_status = "CONFIRMED"`;
  // The first true line blocks the price. An empty result is the only way to an offer.
  const REASONS = [
    [`(${weightOk}) = false`, "น้ำหนักไม่ครบหรือไม่ถูกต้อง"],
    [`${empty(v.condition)} = "blurry"`, "ภาพไม่ชัด"],
    [has("multiple_items"), "มีหลายชิ้นในภาพ"],
    [CONFLICT, "ข้อมูลที่ลูกค้าแจ้งไม่ตรงกับตราประทับ"],
    [`6.doubt = "true"`, "ลูกค้าแจ้งว่ามีงานชุบ อัญมณี หรืออาจไม่แท้"],
    [`${METAL} = "unknown"`, "ไม่ทราบชนิดโลหะ"],
    [`${GRADE} = "none"`, "ไม่ทราบความบริสุทธิ์"],
    [`(${SOURCE} = "stamp") & ((ifempty(${v.confidence}; "low") = "low") | (ifempty(${v.metalConfidence}; "low") = "low"))`, "ความมั่นใจของการอ่านภาพต่ำ"],
    [has("possible_plating"), "อาจเป็นงานชุบ"],
    [has("non_metal_parts"), "มีหินหรือส่วนที่ไม่ใช่โลหะ ต้องใช้น้ำหนักโลหะสุทธิ"],
    ...problems,
    [`(${confirmed}) = false`, "ยังไม่ยืนยันความบริสุทธิ์ (UNCONFIRMED) รอพนักงานตรวจสอบ"],
  ];
  const metalTh = (x) => `switch(${x}; "gold"; "ทอง"; "silver"; "เงิน"; "platinum"; "แพลทินัม"; "white_gold"; "ทองขาว (White Gold)"; "ไม่ทราบ")`;
  const gradeTh = `switch(${GRADE}; "9999"; "99.99%"; "999"; "99.9%"; "990"; "99%"; "965"; "96.5%"; "916"; "22K (916)"; "750"; "18K (750)"; "585"; "14K (585)"; "375"; "9K (375)"; "none"; "ไม่ทราบ"; ${GRADE})`;
  const money = (x) => `formatNumber(${x}; 2; "."; ",")`;
  const METAL_VALUE = `round(${zero(weight)} * ${num("purity_fraction")} * ${num("pure_price_per_gram")} * 100) / 100`;
  const ESTIMATE = `round(${zero(weight)} * ${num("buy_price_per_gram")} * 100) / 100`;
  const QUOTE = `ประเมินเบื้องต้นจากรูปและน้ำหนักที่แจ้งค่ะ
ชนิด: ${e(metalTh(METAL))} ${e(gradeTh)}
ความบริสุทธิ์: ${e(`if(${confirmed}; "พนักงานตรวจสอบแล้ว"; "ยังไม่ยืนยัน")`)}
น้ำหนัก: ${e(weight)} กรัม
ราคารับซื้อเบื้องต้น: ${e(`if(${confirmed}; ${money(ESTIMATE)}; "NOT_AVAILABLE")`)} บาท

ราคานี้ยังไม่ใช่ใบเสนอราคาค่ะ ราคาจริงขึ้นกับผลตรวจชิ้นงานที่สาขา`;
  const OFFER = `substring(md5(${MID}); 0; 12)`;
  setVars({ id: K, label: "คำนวณมูลค่า (สูตรคงที่ ไม่ใช้ AI)", follows: P }, {
    reason: e(firstProblem(REASONS)),
    metal: e(METAL), grade: e(GRADE), source: e(SOURCE),
    offer_id: e(OFFER), // ties the approve button to this result
    button: `[{"text":"อนุมัติ ส่งราคานี้ให้ลูกค้า","callback_data":"ok:${e(SENDER)}:${e(OFFER)}"}]`,
    metal_value: e(`if(${confirmed}; ${METAL_VALUE}; ignore)`), estimate: e(`if(${confirmed}; ${ESTIMATE}; ignore)`),
    price_record: record, quote: jsonText(QUOTE), // ready for the JSON request; used only when reason is empty
  });
  const AUTO = "AUTO_APPRAISAL_MODE";
  // Automatic price: every condition must hold. Anything else goes to staff.
  const autoRule = [is(`${K}.reason`, ""), is("6.purity_status", "CONFIRMED"), is("6.auto_enabled", "true"), is(empty(`${C}.mode`), AUTO), is(`${K}.source`, "stamp"), is(empty(v.confidence), "high"), is(empty(v.metalConfidence), "high"), cond(e(zero(`${C}.auto_max_estimate_thb`)), "number:greaterorequal", `{{${K}.estimate}}`)];
  const staffRule = [[not(`${K}.reason`, "")], [not("6.purity_status", "CONFIRMED")], [not("6.auto_enabled", "true")], [not(empty(`${C}.mode`), AUTO)], [not(`${K}.source`, "stamp")], [not(empty(v.confidence), "high")], [not(empty(v.metalConfidence), "high")], [cond(`{{${K}.estimate}}`, "number:greater", e(zero(`${C}.auto_max_estimate_thb`)))]];
  const isAuto = `(${K}.reason = "") & (${confirmed}) & (6.auto_enabled = "true") & (${empty(`${C}.mode`)} = "${AUTO}") & (${K}.source = "stamp") & (${empty(v.confidence)} = "high") & (${empty(v.metalConfidence)} = "high") & (${K}.estimate <= ${zero(`${C}.auto_max_estimate_thb`)})`;
  const MODE = `if(6.auto_enabled = "true"; ifempty(${C}.mode; "PILOT_MODE"); "PILOT_MODE")`; // the mode in effect
  const ok = (x) => e(`if(${K}.reason = ""; ${x}; ignore)`);
  const H = base + 4, D = base + 5;
  putRecord({ id: H, label: "บันทึกประวัติ (ก่อนส่ง)", follows: K }, "HISTORY", `${e(SENDER)}:{{3.photo_mid}}`, {
    valuation_id: `${e(SENDER)}:{{3.photo_mid}}`, page_id: e(PAGE), psid: e(SENDER),
    metal_type: `{{${K}.metal}}`, purity_grade: `{{${K}.grade}}`, visible_stamp: e(`substring(${empty(v.stamp)}; 0; 40)`), purity_source: `{{${K}.source}}`,
    weight_grams: e(zero(weight)), purity_verified: e(confirmed), purity_status: "{{6.purity_status}}",
    market_price: ok(`${P}.pure_price_per_gram`), metal_value: ok(`${K}.metal_value`), estimated_value: ok(`${K}.estimate`),
    price_source: ok(`${P}.price_source`), price_updated_at: ok(`${P}.updated_at`),
    confidence: e(empty(v.confidence)), image_reference: "{{3.photo_mid}}",
    valuation_status: e(`if(${K}.reason = ""; "preliminary"; "insufficient_data")`), status_reason: `{{${K}.reason}}`,
    mode: e(MODE), delivery: e(`if(${isAuto}; "auto"; "staff_review")`),
    prompt_version: PROMPT_VERSION, created_at: "{{now}}",
  });
  handler(H, "Resume");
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
${BAR}`,
    { replyMarkupAssembleType: "reply_markup_enter", replyMarkup: `{"inline_keyboard":[${e(`if(${K}.reason = ""; ${K}.button; "")`)}]}` });
  customer({ id: base + 8, label: "แจ้งลูกค้าว่ากำลังตรวจ (ไม่มีราคา)", follows: base + 7 }, PLEASE_CHECK);
  saveState({ id: base + 9, label: "ปิดรายการ: รอพนักงาน", follows: base + 8 }, {
    status: e(`if(${K}.reason = ""; "awaiting_approval"; "staff_review")`), expires_ts: e(`${NOW} + ${PENDING_SEC}`), photo_mid: "{{3.photo_mid}}",
    offer_id: ok(`${K}.offer_id`), offer_metal: ok(`${K}.metal`), offer_grade: ok(`${K}.grade`), offer_price: ok(`${P}.buy_price_per_gram`),
    offer_price_record: ok(`${K}.price_record`), offer_text: ok(`${K}.quote`), // exactly what the customer will get; nothing is stored for a blocked item
    purity_status: "{{6.purity_status}}",
  });

  // -- automatic reply (AUTO_APPRAISAL_MODE)
  customer({ id: base + 10, label: "ส่งผลประเมินเบื้องต้นให้ลูกค้า", ...route(D, 1, "AUTO: ผ่านทุกเงื่อนไข", [autoRule]) }, `{{${K}.quote}}`);
  saveState({ id: base + 11, label: "ปิดรายการ: ตอบอัตโนมัติ", follows: base + 10 }, { status: "done" });
};

// fresh photo analysis
add({ id: 30, module: "gateway:WebhookRespond", label: "ตอบ 200 ให้ Meta ก่อนเรียก AI", ...route(7, 3, "น้ำหนักถูกต้อง", [[...waiting("waiting_weight"), is("6.wants_human", "false"), ...goodWeight]]), config: { mapper: { status: 200, body: "EVENT_RECEIVED" } } });
const visionFailed = (id, first) => { handover(first, { parent: { moduleId: id, kind: "errorHandler" } }, "วิเคราะห์ภาพไม่สำเร็จ"); add({ id: first + 3, module: "builtin:Ignore", follows: first + 2 }); };
add({ id: 31, module: "open-router:makeAnApiCall", label: `Vision AI (${MODELS[0]}, prompt ${PROMPT_VERSION})`, follows: 30, config: { parameters: { __IMTCONN__: "__OPENROUTER_CONNECTION_ID__" }, mapper: { url: "/v1/chat/completions", method: "POST", headers: [{ key: "Content-Type", value: "application/json" }], body: vision } } });
visionFailed(31, 80);
add({ id: 32, module: "json:ParseJSON", label: "อ่านผล JSON", follows: 31, config: { mapper: { json: e(`ifempty(31.body.choices[1].message.content; "invalid")`) } } });
visionFailed(32, 84);
add({ id: 33, module: "builtin:BasicRouter", label: "ข้อมูลพอไหม", follows: 32 });
const needInfo = `if((${empty("32.visual_condition")} != "blurry") & (((${stampGrade("32.visible_stamp")} = "") & (${empty("6.d_grade")} = "")) | ((ifempty(32.metal_type; "unknown") = "unknown") & (${empty("6.d_metal")} = ""))); "true"; "false")`;
customer({ id: 34, label: "ถามชนิดและความบริสุทธิ์", ...route(33, 0, "ยังไม่ทราบชนิดหรือความบริสุทธิ์", [[is(needInfo, "true")]]) }, "ยังอ่านตราประทับจากรูปไม่ได้ค่ะ รบกวนแจ้งชนิดโลหะและตราประทับหรือเปอร์เซ็นต์นะคะ เช่น ทอง 18K หรือ เงินแท้ 925\nถ้าไม่ทราบ พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 35, label: "เก็บผลวิเคราะห์ ไม่เรียก AI ซ้ำ", follows: 34 }, {
  status: "waiting_purity", weight_grams: "{{6.weight}}", declared_metal: "{{6.d_metal}}", declared_grade: "{{6.d_grade}}",
  v_object: e(`substring(${empty("32.object_type")}; 0; 60)`), v_metal: "{{32.metal_type}}", v_stamp: e(`substring(${empty("32.visible_stamp")}; 0; 40)`), v_condition: "{{32.visual_condition}}", v_confidence: "{{32.confidence}}", v_metal_confidence: "{{32.metal_confidence}}",
  v_flags: e(`join(32.uncertainties; ",")`), expires_ts: e(`${NOW} + ${SESSION_SEC}`),
}, STATE_FIELDS);
pipeline(40, route(33, 1, "ข้อมูลพอ", [[is(needInfo, "false")]]),
  { object: "32.object_type", metal: "32.metal_type", stamp: "32.visible_stamp", condition: "32.visual_condition", confidence: "32.confidence", metalConfidence: "32.metal_confidence", flags: `join(32.uncertainties; ",")` }, "6.weight");
// customer answered metal/purity: reuse the saved analysis
pipeline(60, route(7, 4, "ตอบชนิด/ความบริสุทธิ์แล้ว", [waiting("waiting_purity")]),
  { object: "3.v_object", metal: "3.v_metal", stamp: "3.v_stamp", condition: "3.v_condition", confidence: "3.v_confidence", metalConfidence: "3.v_metal_confidence", flags: empty("3.v_flags") }, "3.weight_grams");

// ==== 5. questions about selling gold (only when no item is open or waiting for staff)
useIds([268, 272, 273], () => customer({ id: 264, label: "ตอบคำถามรับซื้อทอง (ข้อความคงที่)", ...route(5, 5, "คำถามรับซื้อทอง", [[...fromCustomer, is(image(1), ""), not(TEXT, ""), not(status, "waiting_weight"), not(status, "waiting_purity"), cond(e(zero("3.expires_ts")), "number:less", e(NOW)), is(ASKED, "true")]]) }, e(ANSWER)));

// ==== 6. staff pressed the approve button in Telegram
const [ITEM, PRICE] = [265, 269];
const DATA = empty(`${EVENT}.callback_query.data`);
const WHO = `get(split(${DATA}; ":"); 2)`;
useIds([270], () => getRecord({ id: ITEM, label: "อ่านรายการที่รออนุมัติ", ...route(2, 2, "ปุ่มอนุมัติจากกลุ่มพนักงาน", [[...GENUINE.telegram, is(empty(`${EVENT}.callback_query.message.chat.id`), "__STAFF_CHAT_ID__"), is(`first(split(${DATA}; ":"))`, "ok")]]) }, "STATE", e(WHO)));
useIds([275], () => getRecord({ id: PRICE, label: "ตรวจราคาอีกครั้งก่อนส่ง", follows: ITEM }, "PRICING", `{{${ITEM}.offer_metal}}:{{${ITEM}.offer_grade}}`));
// every price rule again on the record as it is now; the first true line refuses
const NOW_PRICE = priceRules(PRICE, empty(`${ITEM}.offer_metal`), empty(`${ITEM}.offer_grade`));
const REFUSED = firstProblem([
  [`(${empty(`${ITEM}.status`)} != "awaiting_approval") | (${empty(`${ITEM}.offer_id`)} != get(split(${DATA}; ":"); 3))`, "รายการนี้ปิดแล้วหรือมีรายการใหม่แทน"],
  [`${zero(`${ITEM}.expires_ts`)} < ${NOW}`, "เกินเวลาอนุมัติ 2 ชั่วโมง"],
  [`${empty(`${ITEM}.purity_status`)} != "CONFIRMED"`, "ยังไม่ยืนยันความบริสุทธิ์ (UNCONFIRMED)"],
  ...NOW_PRICE.problems,
  [`${NOW_PRICE.num("buy_price_per_gram")} != ${zero(`${ITEM}.offer_price`)}`, "ราคารับซื้อถูกแก้หลังออกรายงาน"],
]);
// a price that is still valid but was edited after the report is refused too
const SAME_RECORD = [NOW_PRICE.record, `{{${ITEM}.offer_price_record}}`];
add({ id: 274, module: "builtin:BasicRouter", label: "อนุมัติได้ไหม", follows: PRICE });
// closed before sending: a second press can never send the price twice
useIds([279], () => saveState({ id: 276, label: "ปิดรายการก่อนส่ง (กันส่งซ้ำ)", ...route(274, 0, "อนุมัติได้", [[is(REFUSED, ""), cond(SAME_RECORD[0], "text:equal", SAME_RECORD[1])]]) }, { status: "done", page_id: `{{${ITEM}.page_id}}`, last_mid: `{{${ITEM}.last_mid}}` }, QUOTA_FIELDS, WHO, ITEM));
useIds([282, 285, 286], () => customer({ id: 278, label: "ส่งราคาที่พนักงานอนุมัติ", follows: 276 }, `{{${ITEM}.offer_text}}`, WHO));
add({ id: 281, module: "datastore:UpdateRecord", label: "บันทึกผู้อนุมัติ", follows: 278, config: { parameters: { datastore: "__DS_HISTORY__" }, mapper: { key: `${e(WHO)}:{{${ITEM}.photo_mid}}`, upsert: false, data: { delivery: "staff_approved", approved_by: `{{${EVENT}.callback_query.from.id}}`, approved_at: "{{now}}" } } } });
useIds([284], () => handler(281, "Resume"));
useIds([287], () => staff({ id: 283, label: "ยืนยันว่าส่งแล้ว", follows: 281 }, `[PRECIOUS AI] ส่งราคาให้ลูกค้าแล้ว\nPSID: ${e(WHO)}`));
useIds([280], () => staff({ id: 277, label: "แจ้งว่าอนุมัติไม่ได้", ...route(274, 1, "อนุมัติไม่ได้", [[not(REFUSED, "")], [cond(SAME_RECORD[0], "text:notequal", SAME_RECORD[1])]]) }, `[PRECIOUS AI] ไม่ได้ส่งราคา: ${e(`ifempty(${REFUSED}; "ข้อมูลราคาถูกแก้หลังออกรายงาน")`)}\nPSID: ${e(WHO)}\nกรุณาตอบเองในกล่องข้อความเพจ`));

export const scenario = {
  teamId: "__TEAM_ID__",
  name: "[TEST] KAI RICHY - Precious AI (Messenger)",
  autoActivate: false,
  scheduling: { type: "immediately" },
  modules,
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = JSON.stringify(scenario, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if (readFileSync(here("scenario.json"), "utf8") !== out) { console.error("scenario.json is out of date: run node build.mjs"); process.exit(1); }
    console.log("scenario.json is up to date");
  } else { writeFileSync(here("scenario.json"), out); console.log(`scenario.json: ${modules.length} modules, ${out.length} bytes`); }
}
