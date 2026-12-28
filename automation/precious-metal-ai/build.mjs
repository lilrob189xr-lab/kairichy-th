// Builds scenario.json: the arguments for Make's `scenario_create`
// (flat module list). Offline; it never talks to Make, Meta or OpenRouter.
//   node build.mjs          write scenario.json
//   node build.mjs --check  fail if scenario.json is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const here = (f) => new URL(f, import.meta.url);
export const PROMPT_VERSION = "v1";
export const MODELS = ["anthropic/claude-haiku-5.5", "anthropic/claude-sonnet-5.6"]; // second = fallback at OpenRouter
const GRAPH = "https://graph.facebook.com/__GRAPH_VERSION__";
const MAX_PRICE_AGE_SEC = 86400;
const SESSION_SEC = 1800; // 30 minutes to answer
const HUMAN_PAUSE_SEC = 1800; // bot stays quiet after staff reply
const MAX_PER_DAY = 5; // new appraisals per customer per 24 h

const prompt = readFileSync(here("vision-prompt.v1.txt"), "utf8").trim();
const schema = JSON.parse(readFileSync(here("vision-schema.json"), "utf8"));

const NOW = `parseNumber(formatDate(now; "X"))`;
const secs = (d) => `parseNumber(formatDate(${d}; "X"))`;
const empty = (p) => `ifempty(${p}; "")`;
const zero = (p) => `ifempty(${p}; 0)`;
const e = (x) => `{{${x}}}`;
const cond = (a, o, b) => ({ a, o, b });
const is = (a, b) => cond(e(a), "text:equal", b);
const not = (a, b) => cond(e(a), "text:notequal", b);

// "}}" and "{{" are Make's expression marks: keep them out of literal JSON.
const spaced = (s) => { while (/\}\}|\{\{/.test(s)) s = s.replace(/\}\}/g, "} }").replace(/\{\{/g, "{ {"); return s; };

// ---- Messenger event (first messaging entry, same paths as the shop's existing bot)
const ev = (path) => empty(`get(1.entry; "1.messaging.1.${path}")`);
const PAGE = empty(`get(1.entry; "1.id")`);
const MID = ev("message.mid");
const TEXT = ev("message.text");
const ECHO = `if(ifempty(get(1.entry; "1.messaging.1.message.is_echo"); false) = true; "true"; "false")`;
const ECHO_APP = ev("message.app_id");
const PSID = `if(${ECHO} = "true"; ${ev("recipient.id")}; ${ev("sender.id")})`;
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
const STAMP = {
  9999: ["9999"], 999: ["999", "AG999", "24K999"], 990: ["990"], 965: ["965", "G965"],
  916: ["916", "22K", "K22", "22KT"], 750: ["750", "18K", "K18", "18KT", "AU750"],
  585: ["585", "14K", "K14", "14KT", "AU585"], 375: ["375", "9K", "K9", "9KT"],
  925: ["925", "S925", "AG925", "STERLING"], 950: ["PT950", "950PT", "PLAT950"], 900: ["PT900", "900PT", "PLAT900"],
};
const stampGrade = (stamp) =>
  `switch(upper(replace(replace(replace(trim(${empty(stamp)}); " "; ""); "."; ""); "%"; "")); ${Object.entries(STAMP).flatMap(([g, s]) => s.map((x) => `"${x}"; "${g}"`)).join("; ")}; "none")`;

// ---- what the customer typed (fixed rules, no AI)
const chain = (x, words, to = "") => words.reduce((acc, w) => `replace(${acc}; "${w}"; "${to}")`, x);
const firstMatch = (x, rules, other) =>
  rules.reduceRight((rest, [words, out]) => `if(${words.map((w) => `contains(${x}; "${w}")`).join(" | ")}; "${out}"; ${rest})`, `"${other}"`);
const gramWord = chain(`lower(trim(${TEXT}))`, ["grams", "gram"], "กรัม");
const T = `if(substring(${gramWord}; length(${gramWord}) - 1; length(${gramWord})) = "g"; substring(${gramWord}; 0; length(${gramWord}) - 1) + "กรัม"; ${gramWord})`;
const noFiller = (x) => `trim(${chain(x, ["น้ำหนัก", "หนัก", "ประมาณ"])})`;
const weightToken = `if(contains(${T}; "กรัม"); last(split(${noFiller(`first(split(${T}; "กรัม"))`)}; " ")); ${noFiller(T)})`;
const digitsGone = chain(empty("4.w"), [..."0123456789"]);
const PURITY_LIKE = ["9999", "99.99", "999", "99.9", "990", "99", "965", "96.5", "950", "925", "92.5", "916", "91.6", "900", "750", "585", "375"];
const isNumber = `((${digitsGone} = "") | (${digitsGone} = ".")) & (length(${empty("4.w")}) > 0) & (length(${empty("4.w")}) < 9) & (${empty("4.w")} != ".")`;
const bareIsPurity = `(4.has_unit = "false") & (${PURITY_LIKE.map((p) => `(${empty("4.w")} = "${p}")`).join(" | ")})`;
const oneWeight = `(length(split(${T}; "กรัม")) < 3)`;
const typedWeight = `parseNumber(if(${oneWeight} & (${isNumber}) & ((${bareIsPurity}) = false); 4.w; "0"); ".")`;
const declaredText = `replace(if(${empty("3.status")} = "waiting_purity"; 4.compact; if(4.has_unit = "true"; replace(4.compact; 4.w + "กรัม"; ""); "")); "."; "")`;
const METAL_WORDS = [
  // "ทองคำขาว" means platinum to some customers and white gold to others: never guess
  [["ทองคำขาว"], ""], [["ทองขาว", "ไวท์โกลด์", "whitegold"], "white_gold"], [["แพลท", "แพลต", "platinum", "pt950", "pt900"], "platinum"],
  [["silver", "เงินแท้", "เครื่องเงิน", "แหวนเงิน", "สร้อยเงิน", "กำไลเงิน", "เงิน925", "เงิน999"], "silver"], [["ทอง", "gold"], "gold"],
];
const GRADE_WORDS = [[["9999"], "9999"], [["999"], "999"], [["965"], "965"], [["925"], "925"], [["750", "18k"], "750"], [["585", "14k"], "585"], [["916", "22k"], "916"], [["950"], "950"], [["900"], "900"], [["375", "9k"], "375"]];
const DOUBT_WORDS = ["ชุบ", "หุ้ม", "ปลอม", "ไม่แท้", "เพชร", "พลอย", "ฝัง", "หิน", "plated", "diamond"];
const HUMAN_WORDS = ["แอดมิน", "พนักงาน", "เจ้าหน้าที่", "ไม่ทราบ", "ไม่รู้", "ไม่มีเครื่องชั่ง", "admin", "human", "staff"];

// ---- module helpers
const modules = [];
const add = (m) => (modules.push({ version: 1, config: {}, ...m }), m.id);
let extra = 200;
const handler = (id, directive) => add({ id: extra++, module: `builtin:${directive}`, parent: { moduleId: id, kind: "errorHandler" }, config: directive === "Resume" ? { mapper: {} } : {} });
const route = (moduleId, index, name, conditions) => ({ parent: { moduleId, kind: "route", index }, filter: { name, conditions } });
const setVars = (at, vars) => add({ module: "util:SetVariables", ...at, config: { mapper: { variables: Object.entries(vars).map(([name, value]) => ({ name, value })) } } });
const getRecord = (at, store, key) => {
  add({ module: "datastore:GetRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, returnWrapped: false } } });
  handler(at.id, "Resume");
};
const putRecord = (at, store, key, data) => {
  add({ module: "datastore:AddRecord", ...at, config: { parameters: { datastore: `__DS_${store}__` }, mapper: { key, overwrite: true, data } } });
};
const staff = (at, text) => {
  add({ module: "telegram:SendReplyMessage", ...at, config: { parameters: { __IMTCONN__: "__STAFF_TELEGRAM_CONNECTION_ID__" }, mapper: { chatId: "__STAFF_CHAT_ID__", text, parseMode: "", disableWebPagePreview: true } } });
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
const customer = (at, text) => {
  graph(at, { url: `${GRAPH}/me/messages`, method: "post", contentType: "json", inputMethod: "jsonString",
    jsonStringBodyContent: `{"recipient":{"id":"${e(PSID)}"},"messaging_type":"RESPONSE","message":{"text":"${jsonText(text)}"} }` });
  const a = extra++;
  staff({ id: a, label: "แจ้งพนักงาน: ส่งลูกค้าไม่สำเร็จ", parent: { moduleId: at.id, kind: "errorHandler" } }, `[PRECIOUS AI] ส่งข้อความถึงลูกค้าไม่สำเร็จ กรุณาตอบเองใน Messenger\nPSID: ${e(PSID)}`);
  add({ id: extra++, module: "builtin:Ignore", follows: a });
};
const STATE_FIELDS = ["photo_url", "photo_url_2", "photo_url_3", "photo_mid", "attempts", "weight_grams", "declared_metal", "declared_grade", "v_object", "v_metal", "v_stamp", "v_condition", "v_confidence", "v_flags", "expires_ts", "human_until_ts", "day_ts", "day_count", "created_at"];
const saveState = (at, over) => {
  putRecord(at, "STATE", e(PSID), { record_key: e(PSID), page_id: e(PAGE), status: "{{3.status}}", last_mid: e(MID), ...Object.fromEntries(STATE_FIELDS.map((f) => [f, `{{3.${f}}}`])), ...over });
  handler(at.id, "Ignore");
};

// ==== 1. trigger and entry gate
add({ id: 1, module: "gateway:CustomWebHook", label: "Webhook ใหม่ของ Precious AI", root: "main" });
add({ id: 2, module: "builtin:BasicRouter", label: "ทางเข้า", follows: 1 });
add({
  id: 10, module: "gateway:WebhookRespond", label: "ยืนยัน Webhook กับ Meta",
  ...route(2, 0, "Meta verify (token ต้องตรง)", [[cond(e(empty("1.`hub.challenge`")), "text:notequal", ""), cond(e(empty("1.`hub.verify_token`")), "text:equal", "__VERIFY_TOKEN__")]]),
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
  { status: "human", expires_ts: 0, human_until_ts: e(`${NOW} + ${HUMAN_PAUSE_SEC}`), created_at: "{{now}}" });

const PLEASE_CHECK = "ขอบคุณค่ะ ทีมงานกำลังตรวจสอบข้อมูล และจะตอบกลับในแชตนี้นะคะ ราคาที่แน่นอนต้องตรวจชิ้นงานจริงที่สาขาค่ะ";
const handover = (id, at, why, over = {}, weight = `if(6.weight > 0; 6.weight; "ไม่มี")`) => {
  staff({ id, label: "ส่งต่อพนักงาน", ...at }, `[PRECIOUS AI] ส่งต่อพนักงาน\nเหตุผล: ${why}\nPSID: ${e(PSID)}\nน้ำหนักที่แจ้ง: ${e(weight)}`);
  customer({ id: id + 1, label: "แจ้งลูกค้าว่าส่งต่อ", follows: id }, PLEASE_CHECK);
  saveState({ id: id + 2, label: "ปิดรายการ: ส่งต่อ", follows: id + 1 }, { status: "handover", ...over });
};

// ==== 2. photos
const hasPhoto = not(image(1), "");
const usedToday = e(`if(${dayOver}; 0; ${zero("3.day_count")})`);
customer({ id: 12, label: "ถามน้ำหนัก ชนิด ความบริสุทธิ์", ...route(5, 1, "รูปใหม่", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:less", String(MAX_PER_DAY))]]) },
  "ได้รับรูปแล้วค่ะ รบกวนแจ้งน้ำหนักเป็นกรัม และถ้าทราบ แจ้งชนิดโลหะกับตราประทับหรือเปอร์เซ็นต์ด้วยนะคะ\nเช่น 5.25 กรัม ทอง 18K\n\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 13, label: "เริ่มรายการใหม่", follows: 12 }, {
  status: "waiting_weight", photo_url: e(image(1)), photo_url_2: e(image(2)), photo_url_3: e(image(3)), photo_mid: e(MID), attempts: 0,
  ...Object.fromEntries(["weight_grams", "declared_metal", "declared_grade", "v_object", "v_metal", "v_stamp", "v_condition", "v_confidence", "v_flags"].map((f) => [f, "{{ignore}}"])),
  expires_ts: e(`${NOW} + ${SESSION_SEC}`), human_until_ts: 0,
  day_ts: e(`if(${dayOver}; ${NOW}; ${zero("3.day_ts")})`), day_count: e(`if(${dayOver}; 1; ${zero("3.day_count")} + 1)`), created_at: "{{now}}",
});
saveState({ id: 14, label: "เพิ่มรูปในรายการเดิม (สูงสุด 3)", ...route(5, 2, "รูปเพิ่มระหว่างรอน้ำหนัก", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "true"), is(empty("3.photo_url_3"), "")]]) }, {
  photo_url_2: e(`if(${empty("3.photo_url_2")} = ""; ${image(1)}; 3.photo_url_2)`),
  photo_url_3: e(`if(${empty("3.photo_url_2")} = ""; ""; ${image(1)})`),
});

// over the daily quota: tell staff once, then stay quiet until the day is over
handover(15, route(5, 4, "เกินโควตารายวัน (แจ้งครั้งเดียว)", [[...fromCustomer, hasPhoto, is(LIVE_SESSION, "false"), cond(usedToday, "number:equal", String(MAX_PER_DAY))]]),
  `ลูกค้าส่งรูปเกิน ${MAX_PER_DAY} รายการใน 24 ชั่วโมง`, { day_count: MAX_PER_DAY + 1 }, `"ไม่มี"`);

// ==== 3. text while a session is open
setVars({ id: 4, label: "แยกน้ำหนักจากข้อความ", ...route(5, 3, "ข้อความระหว่างรอข้อมูล", [
  [...fromCustomer, is(image(1), ""), not(TEXT, ""), is(status, "waiting_weight")],
  [...fromCustomer, is(image(1), ""), not(TEXT, ""), is(status, "waiting_purity")],
]) }, {
  w: e(weightToken), has_unit: e(`if(contains(${T}; "กรัม"); "true"; "false")`), compact: e(`replace(${T}; " "; "")`),
});
setVars({ id: 6, label: "ตรวจน้ำหนัก / ข้อมูลที่ลูกค้าแจ้ง", follows: 4 }, {
  weight: e(typedWeight),
  d_metal: e(firstMatch(declaredText, METAL_WORDS, "")),
  d_grade: e(firstMatch(declaredText, GRADE_WORDS, "")),
  wants_human: e(`if(${HUMAN_WORDS.map((w) => `contains(4.compact; "${w}")`).join(" | ")}; "true"; "false")`),
  doubt: e(`if(${DOUBT_WORDS.map((w) => `contains(4.compact; "${w}")`).join(" | ")}; "true"; "false")`),
  open: e(`if(${zero("3.expires_ts")} > ${NOW}; "true"; "false")`),
  img_mid: IMG_MID,
});
add({ id: 7, module: "builtin:BasicRouter", label: "ขั้นตอนถัดไป", follows: 6 });

customer({ id: 20, label: "หมดเวลา", ...route(7, 0, "เกิน 30 นาที", [[is("6.open", "false")]]) }, "รายการนี้หมดเวลาแล้วค่ะ รบกวนส่งรูปอีกครั้งนะคะ");
saveState({ id: 21, label: "ปิดรายการหมดเวลา", follows: 20 }, { status: "expired" });

const waiting = (s) => [is("6.open", "true"), is(status, s)];
const goodWeight = [cond("{{6.weight}}", "number:greater", "0"), cond("{{6.weight}}", "number:less", "2000")];
const badWeight = (rest) => [[...rest, cond("{{6.weight}}", "number:less", "0.001")], [...rest, cond("{{6.weight}}", "number:greater", "1999.999")]];
const firstTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:less", "1")];
customer({ id: 22, label: "ถามน้ำหนักใหม่", ...route(7, 1, "น้ำหนักไม่ถูกต้อง (ครั้งแรก)", badWeight(firstTry)) }, "ขออภัยค่ะ รบกวนแจ้งน้ำหนักเป็นตัวเลขพร้อมหน่วยกรัมนะคะ เช่น 5.25 กรัม\nถ้าไม่ทราบน้ำหนัก พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 23, label: "นับครั้งที่ถามซ้ำ", follows: 22 }, { attempts: 1, expires_ts: e(`${NOW} + ${SESSION_SEC}`) });

const secondTry = [...waiting("waiting_weight"), is("6.wants_human", "false"), cond(e(zero("3.attempts")), "number:greater", "0")];
handover(24, route(7, 2, "ขอคุยกับพนักงาน / ไม่ทราบน้ำหนัก / ผิดซ้ำ", [[...waiting("waiting_weight"), is("6.wants_human", "true")], ...badWeight(secondTry)]), "ลูกค้าไม่ทราบน้ำหนัก ขอคุยกับพนักงาน หรือพิมพ์น้ำหนักไม่ถูกต้อง 2 ครั้ง");

// ==== 4. valuation: one pipeline, two sources (fresh vision result / saved one)
const pipeline = (base, at, v, weight) => {
  const [R, P, C, K] = [base, base + 1, base + 2, base + 3];
  const sGrade = stampGrade(v.stamp);
  const sMetal = `ifempty(${v.metal}; "unknown")`;
  const dMetal = `ifempty(6.d_metal; ${empty("3.declared_metal")})`;
  const dGrade = `ifempty(6.d_grade; ${empty("3.declared_grade")})`;
  setVars({ id: R, label: "สรุปโลหะ/ความบริสุทธิ์ และที่มา", ...at }, {
    metal: e(`if(${sMetal} != "unknown"; ${sMetal}; ifempty(${dMetal}; "unknown"))`),
    grade: e(`if(${sGrade} != "none"; ${sGrade}; ifempty(${dGrade}; "none"))`),
    source: e(`if((${sGrade} != "none") & (${sMetal} != "unknown"); "stamp"; if((${dMetal} != "") | (${dGrade} != ""); "customer"; "none"))`),
    conflict: e(`if(((${sMetal} != "unknown") & (${dMetal} != "") & (${dMetal} != ${sMetal})) | ((${sGrade} != "none") & (${dGrade} != "") & (${dGrade} != ${sGrade})); "true"; "false")`),
    grams: e(weight),
  });
  getRecord({ id: P, label: "ราคาโลหะ (metal:grade)", follows: R }, "PRICING", `{{${R}.metal}}:{{${R}.grade}}`);
  getRecord({ id: C, label: "Feature Flag (โหมดและเพดานราคา)", follows: P }, "CONFIG", "precious_ai");
  const num = (f) => zero(`${P}.${f}`);
  const age = `(${NOW} - ${secs(`ifempty(${P}.updated_at; addDays(now; -999))`)})`;
  const has = (code) => `contains(${v.flags}; "${code}")`;
  const REASONS = [
    [`${empty(v.condition)} = "blurry"`, "ภาพไม่ชัด"],
    [has("multiple_items"), "มีหลายชิ้นในภาพ"],
    [`${R}.conflict = "true"`, "ข้อมูลที่ลูกค้าแจ้งไม่ตรงกับตราประทับ"],
    [`6.doubt = "true"`, "ลูกค้าแจ้งว่ามีงานชุบ อัญมณี หรืออาจไม่แท้"],
    [`${R}.metal = "unknown"`, "ไม่ทราบชนิดโลหะ"],
    [`${R}.grade = "none"`, "ไม่ทราบความบริสุทธิ์"],
    [`(${R}.source = "stamp") & (ifempty(${v.confidence}; "low") = "low")`, "ความมั่นใจของการอ่านภาพต่ำ"],
    [has("possible_plating"), "อาจเป็นงานชุบ"],
    [has("non_metal_parts"), "มีหินหรือส่วนที่ไม่ใช่โลหะ ต้องใช้น้ำหนักโลหะสุทธิ"],
    [`${empty(`${P}.metal_type`)} = ""`, "ไม่มีราคาสำหรับโลหะและความบริสุทธิ์นี้"],
    [`ifempty(${P}.active; false) = false`, "ราคานี้ถูกปิดใช้งาน"],
    [`${empty(`${P}.currency`)} != "THB"`, "สกุลเงินของราคาไม่ใช่บาท"],
    [`${empty(`${P}.price_source`)} = ""`, "ราคาไม่มีแหล่งที่มา"],
    [`(${age} > ${MAX_PRICE_AGE_SEC}) | (${age} < -300)`, "ราคาไม่เป็นปัจจุบัน (เกิน 24 ชั่วโมง)"],
    [`(${num("purity_fraction")} <= 0) | (${num("purity_fraction")} > 1) | (${num("pure_price_per_gram")} <= 0) | (${num("buy_price_per_gram")} <= 0) | (${num("buy_price_per_gram")} > (${num("purity_fraction")} * ${num("pure_price_per_gram")}))`, "ข้อมูลราคาผิดปกติ"],
  ];
  setVars({ id: K, label: "คำนวณมูลค่า (สูตรคงที่ ไม่ใช้ AI)", follows: C }, {
    reason: e(REASONS.reduceRight((rest, [c, text]) => `if(${c}; "${text}"; ${rest})`, `""`)),
    metal_value: e(`round(${R}.grams * ${num("purity_fraction")} * ${num("pure_price_per_gram")} * 100) / 100`),
    estimate: e(`round(${R}.grams * ${num("buy_price_per_gram")} * 100) / 100`),
  });
  const AUTO = "AUTO_APPRAISAL_MODE";
  // Automatic price: every condition must hold. Anything else goes to staff.
  const autoRule = [is(`${K}.reason`, ""), is(empty(`${C}.mode`), AUTO), is(`${R}.source`, "stamp"), is(empty(v.confidence), "high"), cond(e(zero(`${C}.auto_max_estimate_thb`)), "number:greaterorequal", `{{${K}.estimate}}`)];
  const staffRule = [[not(`${K}.reason`, "")], [not(empty(`${C}.mode`), AUTO)], [not(`${R}.source`, "stamp")], [not(empty(v.confidence), "high")], [cond(`{{${K}.estimate}}`, "number:greater", e(zero(`${C}.auto_max_estimate_thb`)))]];
  const isAuto = `(${K}.reason = "") & (${empty(`${C}.mode`)} = "${AUTO}") & (${R}.source = "stamp") & (${empty(v.confidence)} = "high") & (${K}.estimate <= ${zero(`${C}.auto_max_estimate_thb`)})`;
  const ok = (x) => e(`if(${K}.reason = ""; ${x}; ignore)`);
  const H = base + 4, D = base + 5;
  putRecord({ id: H, label: "บันทึกประวัติ (ก่อนส่ง)", follows: K }, "HISTORY", `${e(PSID)}:{{3.photo_mid}}`, {
    valuation_id: `${e(PSID)}:{{3.photo_mid}}`, page_id: e(PAGE), psid: e(PSID),
    metal_type: `{{${R}.metal}}`, purity_grade: `{{${R}.grade}}`, visible_stamp: e(`substring(${empty(v.stamp)}; 0; 40)`), purity_source: `{{${R}.source}}`,
    weight_grams: `{{${R}.grams}}`, purity_verified: false,
    market_price: ok(`${P}.pure_price_per_gram`), metal_value: ok(`${K}.metal_value`), estimated_value: ok(`${K}.estimate`),
    price_source: ok(`${P}.price_source`), price_updated_at: ok(`${P}.updated_at`),
    confidence: e(empty(v.confidence)), image_reference: "{{3.photo_mid}}",
    valuation_status: e(`if(${K}.reason = ""; "preliminary"; "insufficient_data")`), status_reason: `{{${K}.reason}}`,
    mode: e(`ifempty(${C}.mode; "PILOT_MODE")`), delivery: e(`if(${isAuto}; "auto"; "staff_review")`),
    prompt_version: PROMPT_VERSION, created_at: "{{now}}",
  });
  handler(H, "Resume");
  add({ id: D, module: "builtin:BasicRouter", label: "PILOT หรือ AUTO", follows: H });

  const metalTh = `switch(${R}.metal; "gold"; "ทอง"; "silver"; "เงิน"; "platinum"; "แพลทินัม"; "white_gold"; "ทองขาว (White Gold)"; "ไม่ทราบ")`;
  const money = (x) => `formatNumber(${x}; 2; "."; ",")`;
  const QUOTE = `ประเมินเบื้องต้นจากรูปและน้ำหนักที่แจ้งค่ะ
ชนิดโลหะ: ${e(metalTh)}
ตราประทับที่อ่านได้: {{${R}.grade}} (ยังไม่ยืนยันความบริสุทธิ์)
น้ำหนัก: {{${R}.grams}} กรัม
ราคารับซื้อเบื้องต้น: ${e(money(`${K}.estimate`))} บาท

ราคานี้ยังไม่ใช่ใบเสนอราคาค่ะ ราคาจริงขึ้นกับผลตรวจชิ้นงานที่สาขา`;

  // -- staff review (PILOT_MODE, and every uncertain case in AUTO)
  const N = base + 6;
  graph({ id: N, label: "ชื่อลูกค้า (ให้พนักงานหาแชตเจอ)", ...route(D, 0, "พนักงานตรวจก่อน", staffRule) }, { url: `${GRAPH}/${e(PSID)}`, method: "get", queryParameters: [{ name: "fields", value: "first_name,last_name" }] });
  handler(N, "Resume");
  const shown = (x) => e(`if(${K}.reason = ""; ${money(x)}; "ไม่แสดง")`);
  staff({ id: base + 7, label: "ส่งรายงานให้พนักงานตรวจ", follows: N }, `KAI RICHY
PRECIOUS METAL AI
โหมด: ${e(`ifempty(${C}.mode; "PILOT_MODE")`)} (ลูกค้ายังไม่เห็นราคา)

ลูกค้า: ${e(`ifempty(${N}.data.first_name; "ไม่ทราบชื่อ")`)} ${e(empty(`${N}.data.last_name`))}
PSID: ${e(PSID)}

ประเภทเครื่องประดับ: ${e(`substring(ifempty(${v.object}; "ไม่ระบุ"); 0; 60)`)}
ประเภทโลหะ: ${e(metalTh)}
น้ำหนัก: {{${R}.grams}} กรัม (ลูกค้าแจ้ง)
ตราประทับ: ${e(`substring(ifempty(${v.stamp}; "ไม่พบ"); 0; 40)`)}
ความบริสุทธิ์: ${e(`if(${R}.grade = "none"; "ไม่ทราบ"; ${R}.grade)`)}
สถานะการยืนยัน: ยังไม่ยืนยัน (ที่มา: ${e(`switch(${R}.source; "stamp"; "ตราประทับในภาพ"; "customer"; "ลูกค้าแจ้ง"; "ไม่มีข้อมูล")`)})
ราคาตลาด (บาท/กรัม เนื้อบริสุทธิ์): ${shown(`${P}.pure_price_per_gram`)}
มูลค่าเนื้อโลหะ (บาท): ${shown(`${K}.metal_value`)}
ส่วนต่างรับซื้อ (บาท): ${shown(`${K}.metal_value - ${K}.estimate`)}
ราคาประเมินเบื้องต้น (บาท): ${shown(`${K}.estimate`)}
ระดับความมั่นใจ: ${e(`switch(ifempty(${v.confidence}; "low"); "high"; "สูง"; "medium"; "ปานกลาง"; "ต่ำ")`)}
${e(`if(${K}.reason = ""; "แหล่งราคา: "; "สถานะ: Insufficient Data - ")`)}${e(`if(${K}.reason = ""; ${P}.price_source; ${K}.reason)`)}

ตรวจแล้วตอบลูกค้าเองในกล่องข้อความเพจ

หมายเหตุ:
ผลประเมินจากภาพและข้อมูลเบื้องต้น ไม่ใช่การรับรองโลหะหรือใบเสนอราคารับซื้ออย่างเป็นทางการ`);
  customer({ id: base + 8, label: "แจ้งลูกค้าว่ากำลังตรวจ (ไม่มีราคา)", follows: base + 7 }, PLEASE_CHECK);
  saveState({ id: base + 9, label: "ปิดรายการ: รอพนักงาน", follows: base + 8 }, { status: "staff_review", weight_grams: `{{${R}.grams}}` });

  // -- automatic reply (AUTO_APPRAISAL_MODE)
  customer({ id: base + 10, label: "ส่งผลประเมินเบื้องต้นให้ลูกค้า", ...route(D, 1, "AUTO: ผ่านทุกเงื่อนไข", [autoRule]) }, QUOTE);
  saveState({ id: base + 11, label: "ปิดรายการ: ตอบอัตโนมัติ", follows: base + 10 }, { status: "done", weight_grams: `{{${R}.grams}}` });
};

// fresh photo analysis
add({ id: 30, module: "gateway:WebhookRespond", label: "ตอบ 200 ให้ Meta ก่อนเรียก AI", ...route(7, 3, "น้ำหนักถูกต้อง", [[...waiting("waiting_weight"), is("6.wants_human", "false"), ...goodWeight]]), config: { mapper: { status: 200, body: "EVENT_RECEIVED" } } });
const visionFailed = (id, first) => { handover(first, { parent: { moduleId: id, kind: "errorHandler" } }, "วิเคราะห์ภาพไม่สำเร็จ"); add({ id: first + 3, module: "builtin:Ignore", follows: first + 2 }); };
add({ id: 31, module: "open-router:makeAnApiCall", label: `Vision AI (${MODELS[0]}, prompt ${PROMPT_VERSION})`, follows: 30, config: { parameters: { __IMTCONN__: "__OPENROUTER_CONNECTION_ID__" }, mapper: { url: "/v1/chat/completions", method: "POST", headers: [{ key: "Content-Type", value: "application/json" }], body: vision } } });
visionFailed(31, 80);
add({ id: 32, module: "json:ParseJSON", label: "อ่านผล JSON", follows: 31, config: { mapper: { json: e(`ifempty(31.body.choices[1].message.content; "invalid")`) } } });
visionFailed(32, 84);
add({ id: 33, module: "builtin:BasicRouter", label: "ข้อมูลพอไหม", follows: 32 });
const needInfo = `if((${empty("32.visual_condition")} != "blurry") & (((${stampGrade("32.visible_stamp")} = "none") & (${empty("6.d_grade")} = "")) | ((ifempty(32.metal_type; "unknown") = "unknown") & (${empty("6.d_metal")} = ""))); "true"; "false")`;
customer({ id: 34, label: "ถามชนิดและความบริสุทธิ์", ...route(33, 0, "ยังไม่ทราบชนิดหรือความบริสุทธิ์", [[is(needInfo, "true")]]) }, "ยังอ่านตราประทับจากรูปไม่ได้ค่ะ รบกวนแจ้งชนิดโลหะและตราประทับหรือเปอร์เซ็นต์นะคะ เช่น ทอง 18K หรือ เงินแท้ 925\nถ้าไม่ทราบ พิมพ์ว่า ไม่ทราบ ได้เลยค่ะ");
saveState({ id: 35, label: "เก็บผลวิเคราะห์ ไม่เรียก AI ซ้ำ", follows: 34 }, {
  status: "waiting_purity", weight_grams: "{{6.weight}}", declared_metal: "{{6.d_metal}}", declared_grade: "{{6.d_grade}}",
  v_object: e(`substring(${empty("32.object_type")}; 0; 60)`), v_metal: "{{32.metal_type}}", v_stamp: e(`substring(${empty("32.visible_stamp")}; 0; 40)`), v_condition: "{{32.visual_condition}}", v_confidence: "{{32.confidence}}",
  v_flags: e(`join(32.uncertainties; ",")`), expires_ts: e(`${NOW} + ${SESSION_SEC}`),
});
pipeline(40, route(33, 1, "ข้อมูลพอ", [[is(needInfo, "false")]]),
  { object: "32.object_type", metal: "32.metal_type", stamp: "32.visible_stamp", condition: "32.visual_condition", confidence: "32.confidence", flags: `join(32.uncertainties; ",")` }, "6.weight");
// customer answered metal/purity: reuse the saved analysis
pipeline(60, route(7, 4, "ตอบชนิด/ความบริสุทธิ์แล้ว", [waiting("waiting_purity")]),
  { object: "3.v_object", metal: "3.v_metal", stamp: "3.v_stamp", condition: "3.v_condition", confidence: "3.v_confidence", flags: empty("3.v_flags") }, "3.weight_grams");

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
