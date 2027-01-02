#!/usr/bin/env node
// Tell Bing (and other IndexNow engines) that pages changed, so they recrawl sooner.
// Google does not use IndexNow. Not part of the build; run by hand after a deploy.
//
//   node scripts/indexnow-submit.mjs https://www.kairichy.com/page-a https://www.kairichy.com/page-b
//   node scripts/indexnow-submit.mjs --dry-run https://www.kairichy.com/
//
// The key is public by design: it is served at https://www.kairichy.com/<key>.txt
// (public/<key>.txt). Submit only new, changed, redirected or removed pages.
// Spec: https://www.indexnow.org/documentation

const HOST = "www.kairichy.com";
const KEY = "3331ec61e9c8f9d1b67025352e08c998";
const ENDPOINT = "https://api.indexnow.org/indexnow";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const urls = [...new Set(args.filter((a) => a !== "--dry-run"))];

if (urls.length === 0) {
  console.error("Give at least one https://www.kairichy.com/... URL.");
  process.exit(1);
}
const bad = urls.filter((u) => {
  try {
    const p = new URL(u);
    return p.protocol !== "https:" || p.host !== HOST;
  } catch {
    return true;
  }
});
if (bad.length) {
  console.error(`Only https://${HOST}/ URLs are allowed:\n${bad.join("\n")}`);
  process.exit(1);
}
if (urls.length > 10000) {
  console.error("IndexNow takes at most 10,000 URLs per request.");
  process.exit(1);
}

const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls };
if (dryRun) {
  console.log(JSON.stringify(body, null, 2));
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(body),
});
// 200 = received, 202 = received (key check pending), 403 = key file not found, 422 = URL/host mismatch, 429 = too often.
console.log(`IndexNow ${res.status} ${res.statusText} for ${urls.length} URL(s)`);
process.exit(res.status === 200 || res.status === 202 ? 0 : 1);
