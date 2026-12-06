#!/usr/bin/env node
// Find and verify the Google Place ID of each KAI RICHY branch (Places API (New) Text Search).
//
//   GOOGLE_PLACES_API_KEY=... node scripts/find-place-ids.mjs
//
// Prints the candidates for each branch. A candidate is VERIFIED only when its phone number equals the branch phone
// in src/data/branches.ts. Copy a verified ID into src/data/review-places.ts (or Vercel env GOOGLE_PLACE_ID_FLORESTA /
// GOOGLE_PLACE_ID_NAKA). Costs a few Text Search requests (well inside Google's monthly free allowance). Read only.
const key = process.env.GOOGLE_PLACES_API_KEY;
if (!key) { console.error("Set GOOGLE_PLACES_API_KEY"); process.exit(2); }

const branches = [
  { id: "kai-richy-floresta", env: "GOOGLE_PLACE_ID_FLORESTA", phone: "+66934159898",
    queries: ["KAI RICHY Central Phuket Floresta", "ร้านเพชรคุณไก่ริชชี่ เซ็นทรัล ภูเก็ต", "093-415-9898"] },
  { id: "richy-gold-naka", env: "GOOGLE_PLACE_ID_NAKA", phone: "+66829744242",
    queries: ["ริชชี่โกลด์หลอมทอง ตลาดท้ายรถนาคา", "Richy Gold Naka Market Phuket", "082-974-4242"] },
];
const key9 = (s) => (s ?? "").replace(/\D/g, "").slice(-9);
const bias = { circle: { center: { latitude: 7.89, longitude: 98.37 }, radius: 20000 } }; // Phuket Town

let failed = false;
for (const b of branches) {
  const seen = new Map();
  for (const q of b.queries) {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.googleMapsUri" },
      body: JSON.stringify({ textQuery: q, languageCode: "th", regionCode: "TH", locationBias: bias, pageSize: 5 }),
    });
    if (!res.ok) { console.error(`${b.id}: HTTP ${res.status} ${await res.text()}`); failed = true; break; }
    for (const p of (await res.json()).places ?? []) seen.set(p.id, p);
  }
  const want = key9(b.phone);
  console.log(`\n== ${b.id} (phone ${b.phone})`);
  const ok = [...seen.values()].filter((p) => [p.nationalPhoneNumber, p.internationalPhoneNumber].some((x) => key9(x) === want));
  for (const p of seen.values()) {
    const v = ok.includes(p) ? "VERIFIED (phone matches)" : "no phone match";
    console.log(`  ${p.id}  ${v}\n     ${p.displayName?.text} | ${p.formattedAddress} | ${p.nationalPhoneNumber ?? "-"}\n     ${p.googleMapsUri}`);
  }
  if (ok.length === 1) console.log(`  -> ${b.env}=${ok[0].id}`);
  else { console.log(ok.length ? "  -> more than one phone match: confirm by opening the Maps links" : "  -> no verified candidate"); failed = true; }
}
process.exit(failed ? 1 : 0);
