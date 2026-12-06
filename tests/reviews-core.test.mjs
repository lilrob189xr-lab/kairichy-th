// node --experimental-strip-types --test tests/reviews-core.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneKey, phoneMatches, pickFiveStar } from "../src/lib/reviews-core.ts";

const rv = (rating, text, name = "A", extra = {}) => ({
  rating, text: { text, languageCode: "th" }, authorAttribution: { displayName: name, uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a" }, ...extra,
});

test("phoneKey normalises Thai numbers", () => {
  assert.equal(phoneKey("093-415-9898"), "934159898");
  assert.equal(phoneKey("+66 93 415 9898"), "934159898");
  assert.equal(phoneKey("tel:+66934159898"), "934159898");
});

test("phoneMatches guards against another business's Place ID", () => {
  assert.ok(phoneMatches({ nationalPhoneNumber: "093 415 9898" }, "tel:+66934159898"));
  assert.ok(phoneMatches({ internationalPhoneNumber: "+66 93 415 9898" }, "tel:+66934159898"));
  assert.ok(!phoneMatches({ nationalPhoneNumber: "082 974 4242" }, "tel:+66934159898"));
  assert.ok(!phoneMatches({}, "tel:+66934159898"));
});

test("pickFiveStar keeps only 5-star reviews, max 3, order preserved, text unchanged", () => {
  const place = { reviews: [rv(4, "x"), rv(5, "หนึ่ง\nบรรทัดสอง", "B"), rv(5, "สอง", "C"), rv(1, "y"), rv(5, "สาม", "D"), rv(5, "สี่", "E")] };
  const out = pickFiveStar(place);
  assert.deepEqual(out.map((r) => r.author.name), ["B", "C", "D"]);
  assert.equal(out[0].text, "หนึ่ง\nบรรทัดสอง");
  assert.ok(out.every((r) => r.rating === 5));
});

test("pickFiveStar prefers originalText and skips empty or anonymous reviews", () => {
  const out = pickFiveStar({ reviews: [
    rv(5, "translated", "A", { originalText: { text: "ต้นฉบับ", languageCode: "th" } }),
    rv(5, "   ", "B"),
    { rating: 5, text: { text: "no author" } },
  ] });
  assert.equal(out.length, 1);
  assert.equal(out[0].text, "ต้นฉบับ");
});

test("pickFiveStar drops non-https links", () => {
  const out = pickFiveStar({ reviews: [rv(5, "ok", "A", { authorAttribution: { displayName: "A", uri: "javascript:alert(1)", photoUri: "http://x" }, googleMapsUri: "https://maps.google.com/r" })] });
  assert.equal(out[0].author.uri, null);
  assert.equal(out[0].author.photoUri, null);
  assert.equal(out[0].reviewUri, "https://maps.google.com/r");
});
