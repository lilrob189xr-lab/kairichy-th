// End-to-end check of /api/reviews against a mock Places API (no real key, no network).
//   pnpm build && node tests/reviews-api.e2e.mjs
import http from "node:http";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const MOCK_PORT = 4810, APP_PORT = 4811;
const five = (n, name) => ({ rating: 5, text: { text: `รีวิว ${n}`, languageCode: "th" }, authorAttribution: { displayName: name, uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a/x" }, publishTime: "2026-10-01T00:00:00Z" });
const places = {
  PLACE_FLORESTA_OK: { displayName: { text: "KAI RICHY" }, googleMapsUri: "https://maps.google.com/?cid=1", nationalPhoneNumber: "093 415 9898",
    reviews: [five(1, "A"), { ...five(2, "B"), rating: 4 }, five(3, "C"), five(4, "D"), five(5, "E")] },
  PLACE_NAKA_OK: { displayName: { text: "Richy Gold" }, nationalPhoneNumber: "082 974 4242", reviews: [five(1, "N1"), five(2, "N2")] },
  PLACE_WRONG_BIZ: { displayName: { text: "Other shop" }, nationalPhoneNumber: "076 000 0000", reviews: [five(1, "X"), five(2, "Y")] },
  PLACE_FEW_5STAR: { nationalPhoneNumber: "082 974 4242", reviews: [five(1, "Z"), { ...five(2, "Q"), rating: 3 }] },
};
let calls = [];
const mock = http.createServer((req, res) => {
  const id = decodeURIComponent(req.url.split("?")[0].split("/").pop());
  calls.push({ id, key: req.headers["x-goog-api-key"], mask: req.headers["x-goog-fieldmask"] });
  if (id === "PLACE_HTTP_500") { res.writeHead(500); return res.end("{}"); }
  if (id === "PLACE_SLOW_XXXX") return setTimeout(() => { res.writeHead(200); res.end("{}"); }, 9000);
  if (!places[id]) { res.writeHead(404); return res.end("{}"); }
  res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(places[id]));
}).listen(MOCK_PORT);

async function withApp(env, fn) {
  const p = spawn("npx", ["next", "start", "-p", String(APP_PORT)], { env: { ...process.env, VERCEL: "", GOOGLE_PLACES_API_BASE_TEST: `http://127.0.0.1:${MOCK_PORT}`, ...env }, stdio: "ignore", detached: true });
  try {
    for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${APP_PORT}/api/reviews`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
    await fn((q) => fetch(`http://127.0.0.1:${APP_PORT}/api/reviews?${q}`).then(async (r) => ({ status: r.status, cache: r.headers.get("cache-control"), body: await r.json() })));
  } finally { process.kill(-p.pid); await new Promise((r) => setTimeout(r, 800)); }
}
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

await withApp({ GOOGLE_PLACES_API_KEY: "", GOOGLE_PLACE_ID_FLORESTA: "PLACE_FLORESTA_OK" }, async (get) => {
  const r = await get("branch=kai-richy-floresta");
  assert.equal(r.body.ok, false); assert.equal(r.body.reason, "no-key"); assert.equal(calls.length, 0);
  ok("missing key: no section, no upstream call");
  assert.equal((await get("branch=nope")).status, 400); ok("unknown branch rejected");
});

await withApp({ GOOGLE_PLACES_API_KEY: "test-key", GOOGLE_PLACE_ID_FLORESTA: "", GOOGLE_PLACE_ID_NAKA: "" }, async (get) => {
  const r = await get("branch=richy-gold-naka");
  assert.equal(r.body.reason, "no-place-id"); assert.equal(calls.length, 0); ok("unverified Place ID: hidden, no upstream call");
});

await withApp({ GOOGLE_PLACES_API_KEY: "test-key", GOOGLE_PLACE_ID_FLORESTA: "PLACE_FLORESTA_OK", GOOGLE_PLACE_ID_NAKA: "PLACE_NAKA_OK" }, async (get) => {
  const f = await get("branch=kai-richy-floresta&lang=th");
  assert.equal(f.status, 200); assert.equal(f.cache, "no-store"); assert.equal(f.body.ok, true);
  assert.deepEqual(f.body.reviews.map((r) => r.author.name), ["A", "C", "D"]); assert.ok(f.body.reviews.every((r) => r.rating === 5));
  assert.equal(JSON.stringify(f.body).includes("test-key"), false);
  ok("Floresta: only 5-star, max 3, Google order, key not exposed, no-store");
  const k = await get("branch=richy-gold-naka");
  assert.deepEqual(k.body.reviews.map((r) => r.author.name), ["N1", "N2"]); ok("Naka returns only its own reviews");
  const last = calls.at(-1);
  assert.equal(last.key, "test-key"); assert.ok(last.mask.includes("reviews") && !last.mask.includes("*")); ok("server sends key header and an explicit field mask");
});

await withApp({ GOOGLE_PLACES_API_KEY: "test-key", GOOGLE_PLACE_ID_FLORESTA: "PLACE_WRONG_BIZ", GOOGLE_PLACE_ID_NAKA: "PLACE_FEW_5STAR" }, async (get) => {
  assert.equal((await get("branch=kai-richy-floresta")).body.reason, "place-mismatch"); ok("Place ID of another business (phone mismatch): hidden");
  assert.equal((await get("branch=richy-gold-naka")).body.reason, "too-few"); ok("fewer than 2 five-star reviews: hidden");
});

await withApp({ GOOGLE_PLACES_API_KEY: "test-key", GOOGLE_PLACE_ID_FLORESTA: "PLACE_HTTP_500", GOOGLE_PLACE_ID_NAKA: "PLACE_SLOW_XXXX" }, async (get) => {
  const e = await get("branch=kai-richy-floresta"); assert.equal(e.status, 503); assert.equal(e.body.reason, "upstream"); ok("Places API error: 503, generic reason");
  const t0 = Date.now(); const t = await get("branch=richy-gold-naka");
  assert.equal(t.body.reason, "upstream"); assert.ok(Date.now() - t0 < 8500); ok("Places API timeout: gives up after ~6 s");
});

mock.close();
console.log(`# pass ${n}`);
process.exit(0);
