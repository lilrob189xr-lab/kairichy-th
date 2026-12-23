import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Lightweight inline check of reviews-core logic (run with node --test)
// Note: reviews-core.ts is TypeScript; this verifies the expected behavior against compiled/transpiled logic.
import { execSync } from "node:child_process";

describe("reviews-core", () => {
  it("keeps all star ratings 1-5 up to 5 reviews, prefers originalText, and verifies branch phone", () => {
    const out = execSync(
      `npx --yes tsx -e '
import assert from "node:assert/strict";
import { pickReviews, phoneMatches, MAX_REVIEWS } from "./src/lib/reviews-core.ts";

assert.equal(MAX_REVIEWS, 5);

const place = {
  nationalPhoneNumber: "093 415 9898",
  reviews: [
    { rating: 5, originalText: { text: "บริการดีมาก", languageCode: "th" }, text: { text: "Great service", languageCode: "en" }, authorAttribution: { displayName: "A", uri: "https://maps.google.com/u/1", photoUri: "https://lh3.googleusercontent.com/a/1" }, googleMapsUri: "https://maps.google.com/r/1" },
    { rating: 4, originalText: { text: "Nice boutique", languageCode: "en" }, authorAttribution: { displayName: "B" } },
    { rating: 3, text: { text: "Okay", languageCode: "en" }, authorAttribution: { displayName: "C" } },
    { rating: 5, originalText: { text: "   " }, authorAttribution: { displayName: "EmptyText" } },
    { rating: 2, originalText: { text: "Two stars" }, authorAttribution: { displayName: "D" } },
    { rating: 1, originalText: { text: "One star" }, authorAttribution: { displayName: "E" } },
    { rating: 5, originalText: { text: "Sixth review should be capped" }, authorAttribution: { displayName: "F" } },
  ],
};

const picked = pickReviews(place);
assert.equal(picked.length, 5);
assert.deepEqual(picked.map((r) => r.rating), [5, 4, 3, 2, 1]);
assert.equal(picked[0].text, "บริการดีมาก");
assert.equal(picked[0].languageCode, "th");
assert.equal(phoneMatches(place, "tel:+66934159898"), true);
assert.equal(phoneMatches(place, "tel:+66829744242"), false);
console.log("OK");
'`,
      { encoding: "utf8" }
    );
    assert.match(out, /OK/);
  });
  it("returns the rating summary only when Google returns valid values, with quiet TH/EN copy", () => {
    const out = execSync(
      `npx --yes tsx -e '
import assert from "node:assert/strict";
import { pickSummary, formatSummary } from "./src/lib/reviews-core.ts";

assert.deepEqual(pickSummary({ rating: 4.8, userRatingCount: 120 }), { rating: 4.8, userRatingCount: 120 });
assert.deepEqual(pickSummary({}), { rating: null, userRatingCount: null });
assert.deepEqual(pickSummary({ rating: 0, userRatingCount: -3 }), { rating: null, userRatingCount: null });
assert.deepEqual(pickSummary({ rating: 5 }), { rating: 5, userRatingCount: null });
assert.equal(formatSummary(4.8, 120, "th"), "4.8 จาก 5 · 120 รีวิวบน Google");
assert.equal(formatSummary(4.8, 120, "en"), "4.8 out of 5 · 120 reviews on Google");
assert.equal(formatSummary(5, 1, "en"), "5.0 out of 5 · 1 review on Google");
assert.equal(formatSummary(4.75, 1234, "en"), "4.8 out of 5 · 1,234 reviews on Google");
console.log("OK");
'`,
      { encoding: "utf8" }
    );
    assert.match(out, /OK/);
  });
});
