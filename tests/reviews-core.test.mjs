import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";

describe("reviews-core helpers", () => {
  it("keeps all star ratings 1-5 in Google order, prefers originalText, caps at 5, and matches branch phone", () => {
    const out = execSync(
      `npx --yes tsx -e '
import assert from "node:assert/strict";
import { pickReviews, phoneMatches } from "./src/lib/reviews-core.ts";

const place = {
  nationalPhoneNumber: "093 415 9898",
  reviews: [
    { name: "places/p1/reviews/r1", rating: 5, originalText: { text: "บริการดีมาก", languageCode: "th" }, text: { text: "Great service", languageCode: "en" }, authorAttribution: { displayName: "A" }, googleMapsUri: "https://maps.google.com/r1" },
    { name: "places/p1/reviews/r2", rating: 4, text: { text: "Good", languageCode: "en" }, authorAttribution: { displayName: "B" } },
    { name: "places/p1/reviews/r3", rating: 3, originalText: { text: "Okay" }, authorAttribution: { displayName: "C" } },
    { name: "places/p1/reviews/r4", rating: 5, originalText: { text: "   " }, authorAttribution: { displayName: "EmptyText" } },
    { name: "places/p1/reviews/r5", rating: 2, originalText: { text: "Two stars" }, authorAttribution: { displayName: "D" } },
    { name: "places/p1/reviews/r6", rating: 1, originalText: { text: "One star" }, authorAttribution: { displayName: "E" } },
    { name: "places/p1/reviews/r7", rating: 5, originalText: { text: "Sixth review should be capped" }, authorAttribution: { displayName: "F" } },
  ],
};

const picked = pickReviews(place);
assert.equal(picked.length, 5);
assert.deepEqual(picked.map((r) => r.rating), [5, 4, 3, 2, 1]);
assert.equal(picked[0].id, "places/p1/reviews/r1");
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

  it("selects Homepage reviews deterministically from live Google reviews without filtering by star rating", () => {
    const out = execSync(
      `npx --yes tsx -e '
import assert from "node:assert/strict";
import { pickReviews, selectHomepageReviews } from "./src/lib/reviews-core.ts";

const reviews = pickReviews({
  reviews: [
    { name: "places/p/reviews/1", rating: 5, originalText: { text: "Five" }, authorAttribution: { displayName: "A" }, googleMapsUri: "https://maps.google.com/1" },
    { name: "places/p/reviews/2", rating: 2, originalText: { text: "Two" }, authorAttribution: { displayName: "B" }, googleMapsUri: "https://maps.google.com/2" },
    { name: "places/p/reviews/3", rating: 4, originalText: { text: "Four" }, authorAttribution: { displayName: "C" }, googleMapsUri: "https://maps.google.com/3" },
  ],
});

// Empty approval list -> returns all live Google reviews as-is (including low-star)
const def = selectHomepageReviews(reviews, []);
assert.equal(def.isCuratedSubset, false);
assert.deepEqual(def.reviews.map((r) => r.rating), [5, 2, 4]);

// Owner-approved list -> preserves approved order and includes non-5-star reviews
const curated = selectHomepageReviews(reviews, ["https://maps.google.com/2", "places/p/reviews/3"]);
assert.equal(curated.isCuratedSubset, true);
assert.deepEqual(curated.reviews.map((r) => r.rating), [2, 4]);

// Stale IDs not in live response -> falls back safely to live reviews
const stale = selectHomepageReviews(reviews, ["places/p/reviews/999"]);
assert.equal(stale.isCuratedSubset, false);
assert.equal(stale.reviews.length, 3);
console.log("OK");
'`,
      { encoding: "utf8" }
    );
    assert.match(out, /OK/);
  });
});
