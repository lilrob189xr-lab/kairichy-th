// Browser test of the Admin UI against a MOCKED Supabase (Phase 3a).
// Every request to the Supabase host is answered here by Playwright; nothing
// reaches a real database, and any request the mock does not know fails the
// test. The real permission checks (RLS, aal2, constraints) are tested in
// Docker section 7g; this test covers what only the browser shows: list,
// search and filters, the unsaved-changes warning, the conflict flow, the
// confirm dialogs, form errors, photo reordering and creating a draft.
//
//   pnpm build && pnpm start -p 3123   (in another shell)
//   node scripts/admin-ui-mock.e2e.cjs http://localhost:3123
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3123";
const HOST = "waaspffxykxvoxgdmplt.supabase.co";
const UID = "11111111-1111-1111-1111-111111111111";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
// Unsigned fake token: only decoded by supabase-js in the browser, never sent anywhere real.
const token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UID, role: "authenticated", aal: "aal2", exp, session_id: "s" })}.${Buffer.from("fake-signature-not-valid").toString("base64url")}`;
const session = {
  access_token: token, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: exp,
  user: { id: UID, aud: "authenticated", role: "authenticated", email: "admin@example.test",
    factors: [{ id: "f1", factor_type: "totp", status: "verified" }], app_metadata: {}, user_metadata: {} },
};

const T0 = "2026-12-04T01:00:00.000001+00:00";
const T1 = "2026-12-04T02:00:00.000002+00:00";
const base = {
  name_en: null, product_type: null, description: null, product_code: null, price: null, attributes: [],
  material: null, gold_weight: null, diamond_weight: null, ring_size: null, verification: "owner-confirmed",
  confirmed_product_type: false, confirmed_description: false, confirmed_product_code: false,
  confirmed_price: false, confirmed_attributes: false, created_at: T0,
};
let products = [
  { ...base, id: "kr-001", slug: "kr-001", status: "published", sort_order: 1, name: "แหวนทอง", category_id: "gold",
    confirmed_name: true, confirmed_category: true, updated_at: T0 },
  { ...base, id: "kr-002", slug: "kr-002", status: "draft", sort_order: 2, name: "สร้อยเพชร", category_id: "diamond",
    confirmed_name: true, confirmed_category: true, updated_at: T0 },
];
const img = (id, sort, pub) => ({ id, product_id: "kr-001", asset_id: `A${id}`, role: "main", sort_order: sort, is_public: pub,
  hidden_reason: pub ? null : "near-duplicate", src: "/images/logo.png", width: 10, height: 10, alt: pub ? "รูป" : null,
  thumb_src: null, card_src: null, updated_at: T0 });
let images = [img(10, 0, true), img(11, 1, true), img(12, 2, false)];
const categories = [
  { id: "gold", slug: "gold", name_th: "ทอง", name_en: "Gold", status: "confirmed", sort_order: 1 },
  { id: "diamond", slug: "diamond", name_th: "เพชร", name_en: "Diamond", status: "confirmed", sort_order: 2 },
];

const writes = [];
const unknown = [];
let conflictNext = false;

function filterRows(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (v.startsWith("eq.")) out = out.filter((r) => String(r[k]) === v.slice(3));
  }
  return out;
}

async function handle(route) {
  const req = route.request();
  const url = new URL(req.url());
  const method = req.method();
  const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const table = url.pathname.replace("/rest/v1/", "");
  const params = [...url.searchParams].filter(([k]) => !["select", "order", "limit"].includes(k));
  if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
  if (url.pathname === "/rest/v1/admin_users" && method === "GET") return json([{ user_id: UID }]);
  if (table === "categories" && method === "GET") return json(categories);
  if (table === "audit_log" && method === "GET") return json([]);
  if ((table === "products" || table === "product_images") && method === "GET") {
    const rows = filterRows(table === "products" ? products : images, params);
    const single = (req.headers()["accept"] || "").includes("vnd.pgrst.object");
    return single ? json(rows[0] ?? null, rows[0] ? 200 : 406) : json(rows);
  }
  if ((table === "products" || table === "product_images") && method === "PATCH") {
    const body = JSON.parse(req.postData() || "{}");
    writes.push({ table, method, params: Object.fromEntries(params), body });
    const list = table === "products" ? products : images;
    if (conflictNext && table === "products") {
      conflictNext = false;
      // someone else saved first: the row now has a newer updated_at
      const r = list.find((x) => String(x.id) === params.find(([k]) => k === "id")[1].slice(3));
      Object.assign(r, { name: "ชื่อที่คนอื่นแก้", updated_at: T1 });
      return json([]);
    }
    const hits = filterRows(list, params);
    const stamp = new Date(Date.now() + writes.length * 1000).toISOString().replace("Z", "+00:00");
    hits.forEach((r) => Object.assign(r, body, { updated_at: stamp }));
    return json(hits);
  }
  if (table === "products" && method === "POST") {
    const body = JSON.parse(req.postData() || "{}");
    writes.push({ table, method, body });
    const row = { ...base, ...body, created_at: T1, updated_at: T1 };
    products = [...products, row];
    return json([row], 201);
  }
  unknown.push(`${method} ${url.pathname}${url.search}`);
  return route.abort();
}

const problems = [];
let checks = 0;
const check = (ok, msg) => { checks++; if (!ok) problems.push(msg); };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const dialogs = [];
  let dialogAnswer = true;
  page.on("dialog", async (d) => { dialogs.push(d.message()); dialogAnswer ? await d.accept() : await d.dismiss(); });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) errors.push(m.text()); });
  await page.route(`https://${HOST}/**`, handle);
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${HOST.split(".")[0]}-auth-token`, JSON.stringify(session)]);

  page.on("console", (m) => process.env.DEBUG && console.log("console", m.text().slice(0, 300)));
  page.on("request", (r) => process.env.DEBUG && r.url().includes(HOST) && console.log("req", r.method(), r.url().slice(0, 150)));
  await page.goto(`${BASE}/admin`);
  if (process.env.DEBUG) { await page.waitForTimeout(4000); console.log(await page.locator("section").first().innerText()); }
  await page.getByText("แสดง 2 จาก 2 รายการ").waitFor({ timeout: 15000 });
  check(true, "list loaded");

  // search and filters
  await page.getByLabel("ค้นหา (ชื่อ, slug, รหัส)").fill("สร้อย");
  check(await page.getByText("แสดง 1 จาก 2 รายการ").count() === 1, "search narrows the list");
  await page.getByLabel("ค้นหา (ชื่อ, slug, รหัส)").fill("");
  await page.getByLabel("สถานะ").first().selectOption("published");
  check(await page.getByText("แสดง 1 จาก 2 รายการ").count() === 1, "status filter");
  await page.getByLabel("สถานะ").first().selectOption("");
  await page.getByLabel("หมวดหมู่").first().selectOption("diamond");
  check(await page.getByText("แสดง 1 จาก 2 รายการ").count() === 1, "category filter");
  await page.getByLabel("หมวดหมู่").first().selectOption("");

  // open kr-001, edit, and the unsaved-changes guard
  await page.getByRole("button", { name: "แหวนทอง" }).click();
  const nameBox = page.getByLabel("ชื่อสินค้า (ไทย)");
  await nameBox.fill("แหวนทองใหม่");
  check(await page.getByText("มีการแก้ไขที่ยังไม่บันทึก").count() === 1, "dirty marker shown");
  dialogAnswer = false;
  await page.getByRole("button", { name: "สร้อยเพชร" }).click();
  check(dialogs.at(-1)?.includes("ยังไม่ได้บันทึก"), "switching product asks before dropping edits");
  check(await nameBox.inputValue() === "แหวนทองใหม่", "dismissing keeps the edits");
  dialogAnswer = true;

  // conflict: someone saved first
  conflictNext = true;
  await page.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
  await page.getByText("มีคนบันทึกสินค้านี้หลังจากที่คุณเปิดไว้").waitFor();
  const w1 = writes.at(-1);
  check(w1.params.updated_at === `eq.${T0}`, `save carries the loaded updated_at (${w1.params.updated_at})`);
  check(JSON.stringify(w1.body) === JSON.stringify({ name: "แหวนทองใหม่" }), `patch has only the changed column: ${JSON.stringify(w1.body)}`);
  await page.getByRole("button", { name: "โหลดข้อมูลล่าสุด (ทิ้งการแก้ไขของคุณ)" }).click();
  check(await nameBox.inputValue() === "ชื่อที่คนอื่นแก้", "conflict: latest data loaded after confirm");

  // validation stops a bad save before any request
  const before = writes.length;
  await page.getByLabel("ราคา (บาท)").fill("-1");
  await page.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
  await page.getByText("ราคาต้องเป็นตัวเลขไม่ติดลบ").waitFor();
  check(writes.length === before, "invalid price: nothing sent");
  await page.getByLabel("ราคา (บาท)").fill("");

  // a good save
  await nameBox.fill("แหวนทองแท้");
  await page.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
  await page.getByText("บันทึกแล้ว").first().waitFor();
  check(writes.at(-1).params.updated_at === `eq.${T1}`, "second save uses the newer updated_at");

  // unpublish asks first; cancel sends nothing
  dialogAnswer = false;
  const n = writes.length;
  await page.getByRole("button", { name: "ยกเลิกการเผยแพร่" }).click();
  check(dialogs.at(-1)?.includes("ยกเลิกการเผยแพร่") && writes.length === n, "unpublish: confirm shown, cancel sends nothing");
  dialogAnswer = true;
  await page.getByRole("button", { name: "ยกเลิกการเผยแพร่" }).click();
  await page.getByText("ยกเลิกการเผยแพร่แล้ว").waitFor();
  check(JSON.stringify(writes.at(-1).body) === '{"status":"draft"}', "unpublish sends status draft only");
  await page.getByRole("button", { name: "เผยแพร่", exact: true }).click();
  await page.getByText("เผยแพร่แล้ว", { exact: true }).waitFor();
  check(dialogs.at(-1)?.includes("เผยแพร่") && writes.at(-1).body.status === "published", "publish: confirmed, then sent");

  // photo reorder: 3 single-row updates through a free place
  const w0 = writes.length;
  await page.getByRole("button", { name: "เลื่อนลง" }).first().click();
  await page.getByText("เปลี่ยนลำดับรูปแล้ว").waitFor();
  const steps = writes.slice(w0).map((w) => `${w.params.id}:${w.body.sort_order}`);
  check(JSON.stringify(steps) === JSON.stringify(["eq.10:3", "eq.11:0", "eq.10:1"]), `swap steps ${JSON.stringify(steps)}`);
  check(writes.slice(w0).every((w) => w.params.updated_at), "every photo step carries updated_at");

  // hiding needs a reason; a hidden photo without file cannot be shown
  await page.getByRole("button", { name: "ซ่อนจากเว็บ" }).first().click();
  check(await page.getByText("เลือกเหตุผลที่ซ่อนรูปก่อน").count() === 1, "hide without a reason is stopped");

  // new draft
  await page.getByRole("button", { name: "เพิ่มสินค้าใหม่ (ฉบับร่าง)" }).click();
  await page.getByLabel("slug (ส่วนท้ายของ URL)").fill("gold-ring-new");
  await page.getByLabel("ชื่อสินค้า (ไทย)").fill("แหวนใหม่");
  await page.getByRole("button", { name: "สร้างฉบับร่าง" }).click();
  check(await page.getByText("ต้องติ๊กยืนยันชื่อ").count() >= 1, "new draft: unconfirmed name is stopped");
  await page.getByLabel("เจ้าของยืนยันชื่อแล้ว").check();
  await page.getByRole("button", { name: "สร้างฉบับร่าง" }).click();
  await page.getByText("ประวัติการแก้ไข (อ่านอย่างเดียว)").waitFor();
  const post = writes.at(-1);
  check(post.method === "POST" && post.body.id === "gold-ring-new" && post.body.status === "draft" && post.body.sort_order === 3,
    `new draft insert: ${JSON.stringify(post.body)}`);
  check(await page.getByText("ต้องมีรูปที่แสดงบนเว็บอย่างน้อย 1 รูป").count() >= 1, "new draft explains why it cannot be published yet");

  await page.screenshot({ path: process.env.SHOT || "/dev/null", fullPage: true }).catch(() => {});
  check(unknown.length === 0, `no unmocked Supabase request: ${JSON.stringify(unknown)}`);
  check(writes.every((w) => w.method !== "DELETE"), "no DELETE was ever sent");
  check(errors.length === 0, `no page errors or CSP violations: ${JSON.stringify(errors)}`);
  await browser.close();

  if (problems.length) {
    console.error(`FAIL: ${problems.length} of ${checks} checks\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`PASS: ${checks} admin UI checks (mocked Supabase, ${writes.length} intercepted writes)`);
})().catch((e) => { console.error("FAIL:", e.message); process.exit(1); });
