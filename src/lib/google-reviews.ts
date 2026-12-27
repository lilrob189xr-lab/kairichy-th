// Server-only module: imported ONLY by src/app/api/reviews/route.ts.
// Never import this file from any client component.
import { branches, type BranchId } from "@/data/branches";
import { reviewPlaceEnv, reviewPlaceIds } from "@/data/review-places";
import { MIN_REVIEWS, phoneMatches, pickReviews, pickSummary, type BranchReviewsData, type RawPlace } from "@/lib/reviews-core";

// Google Reviews via Places API (New), Place Details.
// - API key is read strictly from process.env.GOOGLE_PLACES_API_KEY (never NEXT_PUBLIC_).
// - Field mask requests only the fields used (Place Details Enterprise + Atmosphere SKU).
// - Per Google Maps Platform terms, Places review content is NEVER cached or stored in any database or memory cache.
const FIELDS = "displayName,googleMapsUri,nationalPhoneNumber,internationalPhoneNumber,rating,userRatingCount,reviews";
const TIMEOUT_MS = 6000;

export type ReviewsResult =
  | BranchReviewsData
  | { ok: false; reason: "no-key" | "no-place-id" | "unknown-branch" | "place-mismatch" | "empty" | "upstream" };

const apiBase = () =>
  // Test hook for local runs only (never on Vercel): point at a mock server.
  (!process.env.VERCEL && process.env.GOOGLE_PLACES_API_BASE_TEST) || "https://places.googleapis.com";

export const placeIdFor = (id: BranchId) => process.env[reviewPlaceEnv[id]]?.trim() || reviewPlaceIds[id];

export async function getBranchReviews(id: BranchId, lang: "th" | "en"): Promise<ReviewsResult> {
  const branch = branches.find((b) => b.id === id);
  if (!branch) return { ok: false, reason: "unknown-branch" };

  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return { ok: false, reason: "no-key" };

  const placeId = placeIdFor(id);
  if (!placeId || !/^[A-Za-z0-9_-]{10,}$/.test(placeId)) return { ok: false, reason: "no-place-id" };

  try {
    const res = await fetch(
      `${apiBase()}/v1/places/${encodeURIComponent(placeId)}?languageCode=${lang}&regionCode=TH`,
      {
        headers: {
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": FIELDS,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      console.warn(`[reviews] ${id}: Places API HTTP ${res.status}`);
      return { ok: false, reason: "upstream" };
    }

    const place = (await res.json()) as RawPlace;
    if (!phoneMatches(place, branch.phoneHref)) {
      console.warn(`[reviews] ${id}: place phone does not match branch; check Place ID`);
      return { ok: false, reason: "place-mismatch" };
    }

    const reviews = pickReviews(place);
    if (reviews.length < MIN_REVIEWS) {
      return { ok: false, reason: "empty" };
    }

    return {
      ok: true,
      placeName: place.displayName?.text ?? null,
      placeUri: place.googleMapsUri ?? branch.mapsUrl,
      ...pickSummary(place),
      reviews,
    };
  } catch (e) {
    console.warn(`[reviews] ${id}: ${e instanceof Error ? e.name : "error"}`);
    return { ok: false, reason: "upstream" };
  }
}
