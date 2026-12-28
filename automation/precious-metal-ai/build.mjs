// Builds scenario.json: the arguments for Make's `scenario_create`
// (flat module list). Offline; it never talks to Make.
//   node build.mjs          write scenario.json
//   node build.mjs --check  fail if scenario.json is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const here = (f) => new URL(f, import.meta.url);
export const PROMPT_VERSION = "v1";
export const MODEL = "anthropic/claude-haiku-5.5";
const MAX_PRICE_AGE_SEC = 86400;

const prompt = readFileSync(here("vision-prompt.v1.txt"), "utf8").trim();
const schema = JSON.parse(readFileSync(here("vision-schema.json"), "utf8"));

const M = "1.message";
const KEY = `{{${M}.chat.id}}:{{${M}.from.id}}`;
const NOW = `parseNumber(formatDate(now; "X"))`;
const secs = (d) => `parseNumber(formatDate(${d}; "X"))`;
const empty = (p) => `ifempty(${p}; "")`;

// ---- vision request: only the image is dynamic, no chat text is sent to the AI
const vision = (() => {
  const body = JSON.stringify({
    model: MODEL,
    max_tokens: 1500,
    provider: { data_collection: "deny", require_parameters: true },
    response_format: { type: "json_schema", json_schema: { name: "metal_photo", strict: true, schema } },
    messages: [
      { role: "system", content: prompt },
      { role: "user", content: [{ type: "image_url", image_url: { url: "@@IMAGE@@" } }] },
    ],
  });
  if (/\{\{|\}\}/.test(prompt)) throw new Error("prompt must not contain double braces");
  let b = body;
  // "}}" and "{{" are Make's expression marks: keep them out of the literal JSON.
  while (/\}\}|\{\{/.test(b)) b = b.replace(/\}\}/g, "} }").replace(/\{\{/g, "{ {");
  return b.replace("@@IMAGE@@", "data:image/jpeg;base64,{{base64(21.fileOutput)}}");
})();

// ---- purity comes from the stamp through this fixed table, never from the AI's opinion
const STAMP = {
  9999: ["9999"], 999: ["999", "AG999", "24K999"], 990: ["990"], 965: ["965", "G965"],
  916: ["916", "22K", "K22", "22KT"], 750: ["750", "18K", "K18", "18KT", "AU750"],
  585: ["585", "14K", "K14", "14KT", "AU585"], 375: ["375", "9K", "K9", "9KT"],
  925: ["925", "S925", "AG925", "STERLING"], 950: ["PT950", "950PT", "PLAT950"], 900: ["PT900", "900PT", "PLAT900"],
};
const normStamp = `upper(replace(replace(replace(trim(${empty("23.visible_stamp")}); " "; ""); "."; ""); "%"; ""))`;
const grade = `switch(${normStamp}; ${Object.entries(STAMP).flatMap(([g, s]) => s.map((x) => `"${x}"; "${g}"`)).join("; ")}; "none")`;
const has = (code) => `contains(join(23.uncertainties; ","); "${code}")`;
const priceAge = `(${NOW} - ${secs(`ifempty(25.updated_at; addDays(now; -999))`)})`;
const num = (f) => `ifempty(25.${f}; 0)`;

const REASONS = [
  [`${empty("23.visual_condition")} = "blurry"`, "ภาพไม่ชัด กรุณาถ่ายใหม่"],
  [has("multiple_items"), "มีหลายชิ้นในภาพ กรุณาส่งทีละชิ้น"],
  [`ifempty(23.metal_type; "unknown") = "unknown"`, "ระบุประเภทโลหะจากภาพไม่ได้"],
  [`${normStamp} = ""`, "ไม่พบตราประทับที่อ่านได้"],
  [`${grade} = "none"`, "ตราประทับไม่อยู่ในตารางความบริสุทธิ์"],
  [`ifempty(23.confidence; "low") = "low"`, "ความมั่นใจของการอ่านภาพต่ำ"],
  [has("possible_plating"), "อาจเป็นงานชุบ ต้องตรวจเนื้อโลหะ"],
  [has("non_metal_parts"), "มีหินหรือส่วนที่ไม่ใช่โลหะ ต้องใช้น้ำหนักโลหะสุทธิ"],
  [`${empty("25.metal_type")} = ""`, "ไม่มีราคาสำหรับโลหะและความบริสุทธิ์นี้"],
  [`ifempty(25.active; false) = false`, "ราคานี้ถูกปิดใช้งาน"],
  [`${empty("25.currency")} != "THB"`, "สกุลเงินของราคาไม่ใช่บาท"],
  [`${empty("25.price_source")} = ""`, "ราคาไม่มีแหล่งที่มา"],
  [`(${priceAge} > ${MAX_PRICE_AGE_SEC}) | (${priceAge} < -300)`, "ราคาไม่เป็นปัจจุบัน (เกิน 24 ชั่วโมง)"],
  [`(${num("purity_fraction")} <= 0) | (${num("purity_fraction")} > 1) | (${num("pure_price_per_gram")} <= 0) | (${num("buy_price_per_gram")} <= 0) | (${num("buy_price_per_gram")} > (${num("purity_fraction")} * ${num("pure_price_per_gram")}))`, "ข้อมูลราคาผิดปกติ กรุณาตรวจตารางราคา"],
];
const reason = REASONS.reduceRight((rest, [cond, text]) => `if(${cond}; "${text}"; ${rest})`, `""`);

const grams = `parseNumber(4.weight_clean; ".")`;
const baht = (v) => `{{if(26.reason = ""; formatNumber(${v}; 2; "."; ",") ; "ไม่แสดง")}}`;
const REPORT = `KAI RICHY
PRECIOUS METAL AI

ประเภทเครื่องประดับ: {{substring(ifempty(23.object_type; "ไม่ระบุ"); 0; 60)}}
ประเภทโลหะ: {{switch(ifempty(23.metal_type; "unknown"); "gold"; "ทอง"; "silver"; "เงิน"; "platinum"; "แพลทินัม"; "white_gold"; "ทองคำขาว"; "ไม่ทราบ")}}
น้ำหนัก: {{4.weight_clean}} กรัม
ตราประทับ: {{substring(ifempty(23.visible_stamp; "ไม่พบ"); 0; 40)}}
ความบริสุทธิ์: {{if(26.grade = "none"; "ไม่ทราบ"; 26.grade)}}
สถานะการยืนยัน: ยังไม่ยืนยัน (อ่านจากตราประทับในภาพ)
ราคาตลาด (บาท/กรัม เนื้อบริสุทธิ์): ${baht("25.pure_price_per_gram")}
มูลค่าเนื้อโลหะ (บาท): ${baht("26.metal_value")}
ส่วนต่างรับซื้อ (บาท): ${baht("26.metal_value - 26.estimate")}
ราคาประเมินเบื้องต้น (บาท): ${baht("26.estimate")}
ระดับความมั่นใจ: {{switch(ifempty(23.confidence; "low"); "high"; "สูง"; "medium"; "ปานกลาง"; "ต่ำ")}}
{{if(26.reason = ""; "แหล่งราคา: "; "สถานะ: Insufficient Data - ")}}{{if(26.reason = ""; 25.price_source; 26.reason)}}

หมายเหตุ:
ผลประเมินจากภาพและข้อมูลเบื้องต้น ไม่ใช่การรับรองโลหะหรือใบเสนอราคารับซื้ออย่างเป็นทางการ`;

// ---- module helpers
const modules = [];
const add = (m) => (modules.push({ version: 1, config: {}, ...m }), m.id);
let extra = 100;
const swallow = (id, directive = "builtin:Ignore") =>
  add({ id: extra++, module: directive, parent: { moduleId: id, kind: "errorHandler" }, config: directive.endsWith("Resume") ? { mapper: {} } : {} });

const send = (at, text, { forceReply = false, ...rest } = {}) => {
  add({
    module: "telegram:SendReplyMessage", ...at, ...rest,
    config: {
      parameters: { __IMTCONN__: "__TELEGRAM_CONNECTION_ID__" },
      mapper: {
        chatId: `{{${M}.chat.id}}`,
        text,
        parseMode: "",
        messageThreadId: `{{if(ifempty(${M}.is_topic_message; false) = true; ${M}.message_thread_id; ignore)}}`,
        replyToMessageId: `{{${M}.message_id}}`,
        disableWebPagePreview: true,
        ...(forceReply && { replyMarkupAssembleType: "reply_markup_enter", replyMarkup: '{"force_reply":true,"selective":true}' }),
      },
    },
  });
  return at.id;
};
const store = (name) => ({ datastore: `__DS_${name}__` });
const putPending = (at, over) => add({
  module: "datastore:AddRecord", ...at,
  config: {
    parameters: store("PENDING"),
    mapper: {
      key: KEY, overwrite: true,
      data: {
        record_key: KEY, chat_id: `{{${M}.chat.id}}`, user_id: `{{${M}.from.id}}`,
        ...Object.fromEntries(["thread_id", "media_group_id", "photo_file_id", "photo_message_id", "weight_prompt_id", "photo_file_path", "status", "created_at", "expires_at"].map((f) => [f, `{{3.${f}}}`])),
        ...over,
      },
    },
  },
});
const cond = (a, o, b) => (b === undefined ? { a, o } : { a, o, b });

// ---- 1. trigger + 2/3. gate and pending lookup
add({ id: 1, module: "telegram:WatchUpdates", label: "รับข้อความจากบอทใหม่ (แยกจาก Hilo)", root: "main", config: { parameters: { __IMTHOOK__: "__TELEGRAM_HOOK_ID__" } } });
const inGroup = [
  cond(`{{${M}.chat.id}}`, "text:equal", "__ALLOWED_CHAT_ID__"),
  cond(`{{${M}.sender_chat.id}}`, "notexist"),
];
add({
  id: 3, module: "datastore:GetRecord", label: "อ่านรายการรอน้ำหนัก (chat:user)", follows: 1,
  filter: {
    name: "เฉพาะกลุ่ม Richy Gold: รูป หรือข้อความที่ตอบกลับบอท",
    conditions: [
      [...inGroup, cond(`{{last(map(${M}.photo; "file_id"))}}`, "exist")],
      [...inGroup, cond(`{{${M}.text}}`, "exist"), cond(`{{${M}.reply_to_message.from.username}}`, "text:equal", "__BOT_USERNAME__")],
    ],
  },
  config: { parameters: store("PENDING"), mapper: { key: KEY, returnWrapped: false } },
});
swallow(3, "builtin:Resume");
add({ id: 5, module: "builtin:BasicRouter", label: "รูป / ข้อความ", follows: 3 });

// ---- photo route
send({ id: 10 }, "ได้รับภาพเครื่องประดับแล้วครับ กรุณาระบุน้ำหนักเป็นกรัม เช่น 5.25 กรัม\n(ตอบกลับข้อความนี้ภายใน 30 นาที ถ้ามีรูปก่อนหน้าที่ยังไม่ระบุน้ำหนัก ระบบจะใช้รูปนี้แทน)", {
  forceReply: true, label: "ถามน้ำหนัก", parent: { moduleId: 5, kind: "route", index: 0 },
  filter: {
    name: "รูปใหม่ (ไม่ซ้ำ ไม่ใช่รูปถัดไปในอัลบั้มเดียวกัน)",
    conditions: [[
      cond(`{{last(map(${M}.photo; "file_id"))}}`, "exist"),
      cond(`{{${M}.message_id}}`, "text:notequal", `{{ifempty(3.photo_message_id; "-")}}`),
      cond(`{{ifempty(${M}.media_group_id; "none")}}`, "text:notequal", `{{ifempty(3.media_group_id; "-")}}`),
    ]],
  },
});
swallow(10);
putPending({ id: 11, label: "บันทึกรายการรอน้ำหนัก", follows: 10 }, {
  thread_id: `{{${M}.message_thread_id}}`, media_group_id: `{{${M}.media_group_id}}`,
  photo_file_id: `{{last(map(${M}.photo; "file_id"))}}`, photo_message_id: `{{${M}.message_id}}`,
  weight_prompt_id: "{{10.message_id}}", photo_file_path: "", status: "waiting_weight",
  created_at: "{{now}}", expires_at: "{{addMinutes(now; 30)}}",
});

// ---- text route
const unit = ["กรัม", "grams", "gram", "g", " "];
add({
  id: 4, module: "util:SetVariables", label: "แปลงน้ำหนัก / ตรวจอายุรายการ", parent: { moduleId: 5, kind: "route", index: 1 },
  filter: { name: "ข้อความ", conditions: [[cond(`{{last(map(${M}.photo; "file_id"))}}`, "notexist"), cond(`{{${M}.text}}`, "exist")]] },
  config: { mapper: { variables: [
    { name: "weight_clean", value: `{{${unit.reduce((e, u) => `replace(${e}; "${u}"; "")`, `lower(trim(${M}.text))`)}}}` },
    { name: "seconds_left", value: `{{${secs("ifempty(3.expires_at; addDays(now; -999))")} - ${NOW}}}` },
  ] } },
});
add({ id: 6, module: "builtin:BasicIfElse", label: "สถานะของคำตอบ", follows: 4 });
const arm = (index, label, conditions) => ({ parent: { moduleId: 6, kind: "branch", index, label, ...(conditions && { conditions }) } });

swallow(send({ id: 30 }, "ไม่พบรายการที่รอน้ำหนักของคุณครับ กรุณาส่งรูปใหม่ (ต้องเป็นผู้ส่งรูปเองจึงจะระบุน้ำหนักได้)",
  { label: "ไม่มีรายการรอ", ...arm(0, "ไม่มีรายการรอ", [[cond("{{3.photo_file_id}}", "notexist")]]) }));
swallow(send({ id: 31 }, "กรุณาตอบกลับข้อความถามน้ำหนักล่าสุดของคุณครับ",
  { label: "ตอบผิดข้อความ", ...arm(1, "ตอบผิดข้อความ", [[cond(`{{${M}.reply_to_message.message_id}}`, "text:notequal", "{{3.weight_prompt_id}}")]]) }));
swallow(send({ id: 32 }, "รายการนี้เกิน 30 นาทีแล้วครับ กรุณาส่งรูปใหม่",
  { label: "หมดเวลา", ...arm(2, "หมดเวลา", [[cond("{{4.seconds_left}}", "number:less", "1")]]) }));
const delPending = (at) => add({ module: "datastore:DeleteRecord", ...at, config: { parameters: store("PENDING"), mapper: { key: KEY } } });
delPending({ id: 33, label: "ลบรายการหมดเวลา", follows: 32 });

// valid weight: deleting the pending record first is the lock against duplicates
delPending({ id: 20, label: "ล็อกรายการ (กันประเมินซ้ำ)", ...arm(3, "น้ำหนักถูกต้อง", [[
  cond("{{4.weight_clean}}", "text:pattern", "^[0-9]{1,4}(\\.[0-9]{1,3})?$"),
  cond("{{4.weight_clean}}", "number:greater", "0"),
  cond("{{4.weight_clean}}", "number:less", "2000"),
]]) });
const onFail = (id) => { // give the item back so the same photo can be retried
  const a = extra++, b = extra++, c = extra++;
  putPending({ id: a, label: "คืนรายการรอ", parent: { moduleId: id, kind: "errorHandler" } }, {});
  send({ id: b }, "วิเคราะห์ภาพไม่สำเร็จครับ ยังไม่มีการประเมินราคา กรุณาตอบน้ำหนักที่ข้อความเดิมอีกครั้ง", { follows: a, label: "แจ้งวิเคราะห์ไม่สำเร็จ" });
  swallow(b);
  add({ id: c, module: "builtin:Ignore", follows: b });
};
add({ id: 21, module: "telegram:DownloadFile", label: "ดาวน์โหลดรูป", follows: 20, config: { parameters: { __IMTCONN__: "__TELEGRAM_CONNECTION_ID__" }, mapper: { fileId: "{{3.photo_file_id}}" } } });
onFail(21);
add({ id: 22, module: "open-router:makeAnApiCall", label: `Vision AI (${MODEL}, prompt ${PROMPT_VERSION})`, follows: 21, config: { parameters: { __IMTCONN__: "__OPENROUTER_CONNECTION_ID__" }, mapper: { url: "/v1/chat/completions", method: "POST", headers: [{ key: "Content-Type", value: "application/json" }], body: vision } } });
onFail(22);
add({ id: 23, module: "json:ParseJSON", label: "อ่านผล JSON", follows: 22, config: { mapper: { json: `{{ifempty(22.body.choices[1].message.content; "invalid")}}` } } });
onFail(23);
add({ id: 25, module: "datastore:GetRecord", label: "ราคาโลหะ (metal:grade)", follows: 23, config: { parameters: store("PRICING"), mapper: { key: `{{ifempty(23.metal_type; "unknown")}}:{{${grade}}}`, returnWrapped: false } } });
swallow(25, "builtin:Resume");
add({ id: 26, module: "util:SetVariables", label: "คำนวณมูลค่า (สูตรคงที่ ไม่ใช้ AI)", follows: 25, config: { mapper: { variables: [
  { name: "grade", value: `{{${grade}}}` },
  { name: "reason", value: `{{${reason}}}` },
  { name: "metal_value", value: `{{round(${grams} * ${num("purity_fraction")} * ${num("pure_price_per_gram")} * 100) / 100}}` },
  { name: "estimate", value: `{{round(${grams} * ${num("buy_price_per_gram")} * 100) / 100}}` },
] } } });
const ok = (v) => `{{if(26.reason = ""; ${v}; ignore)}}`;
add({ id: 27, module: "datastore:AddRecord", label: "บันทึกประวัติ (ก่อนส่งรายงาน)", follows: 26, config: { parameters: store("HISTORY"), mapper: {
  key: `{{${M}.chat.id}}:{{3.photo_message_id}}`, overwrite: true,
  data: {
    valuation_id: `{{${M}.chat.id}}:{{3.photo_message_id}}`, chat_id: `{{${M}.chat.id}}`, user_id: `{{${M}.from.id}}`,
    metal_type: "{{23.metal_type}}", purity_grade: "{{26.grade}}", visible_stamp: "{{substring(ifempty(23.visible_stamp; \"\"); 0; 40)}}",
    weight_grams: `{{${grams}}}`, purity_verified: false,
    market_price: ok("25.pure_price_per_gram"), metal_value: ok("26.metal_value"), estimated_value: ok("26.estimate"),
    price_source: ok("25.price_source"), price_updated_at: ok("25.updated_at"),
    confidence: "{{23.confidence}}", image_reference: "{{3.photo_file_id}}",
    valuation_status: `{{if(26.reason = ""; "preliminary"; "insufficient_data")}}`, status_reason: "{{26.reason}}",
    prompt_version: PROMPT_VERSION, created_at: "{{now}}",
  } } } });
swallow(27, "builtin:Resume");
swallow(send({ id: 28 }, REPORT, { follows: 27, label: "ส่งรายงานเบื้องต้น" }));

// anything else is not a weight: ask again and point the record at the new prompt
send({ id: 34 }, "อ่านน้ำหนักไม่ได้ครับ กรุณาตอบกลับข้อความนี้เป็นตัวเลขหน่วยกรัม มากกว่า 0 และน้อยกว่า 2000 เช่น 5.25", { forceReply: true, label: "ถามน้ำหนักใหม่", ...arm(4, "น้ำหนักไม่ถูกต้อง") });
swallow(34);
putPending({ id: 35, label: "อัปเดตข้อความถามล่าสุด", follows: 34 }, { weight_prompt_id: "{{34.message_id}}" });

export const scenario = {
  teamId: "__TEAM_ID__",
  name: "[TEST] KAI RICHY - Precious Metal AI",
  autoActivate: false,
  scheduling: { type: "immediately" },
  modules,
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = JSON.stringify(scenario, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if (readFileSync(here("scenario.json"), "utf8") !== out) { console.error("scenario.json is out of date: run node build.mjs"); process.exit(1); }
    console.log("scenario.json is up to date");
  } else { writeFileSync(here("scenario.json"), out); console.log(`scenario.json: ${modules.length} modules`); }
}
