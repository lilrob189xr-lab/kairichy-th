// Server only (imported by the API route alone; never import it from a client component).
import { branches, type BranchId } from "@/data/branches";
import { reviewPlaceEnv, reviewPlaceIds } from "@/data/review-places";
import { MIN_REVIEWS, phoneMatches, pickFiveStar, type BranchReviews, type RawPlace } from "@/lib/reviews-core";

// Google Reviews via Places API (New), Place Details. Server only: the key never reaches the browser.
//
// Field mask: requesting `reviews` bills the request as "Place Details Enterprise + Atmosphere" (the highest field
// sets the SKU), so the other fields add no cost. Phone numbers are requested only to check the Place ID belongs to
// the branch.
//
// Caching: Google's terms do not allow caching Places content (only the Place ID). By default nothing is stored: each
// request goes to Google, and only identical requests that are in flight at the same moment share one upstream call.
// GOOGLE_REVIEWS_CACHE_SECONDS (> 0) turns on a short per-instance memory cache; set it only if the owner has
// confirmed that this is permitted for their account.
const FIELDS = "displayName,googleMapsUri,nationalPhoneNumber,internationalPhoneNumber,reviews";
const TIMEOUT_MS = 6000;

export type ReviewsResult = BranchReviews | { ok: false; reason: "no-key" | "no-place-id" | "unknown-branch" | "place-mismatch" | "too-few" | "upstream" };

const apiBase = () =>
  // Test hook for local runs only (never on Vercel): point at a mock server.
  (!process.env.VERCEL && process.env.GOOGLE_PLACES_API_BASE_TEST) || "https://places.googleapis.com";

export const placeIdFor = (id: BranchId) => process.env[reviewPlaceEnv[id]]?.trim() || reviewPlaceIds[id];

const inflight = new Map<string, Promise<ReviewsResult>>();
const memo = new Map<string, { at: number; value: ReviewsResult }>();

async function fetchBranch(id: BranchId, lang: "th" | "en"): Promise<ReviewsResult> {
  const branch = branches.find((b) => b.id === id);
  if (!branch) return { ok: false, reason: "unknown-branch" };
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return { ok: false, reason: "no-key" };
  const placeId = placeIdFor(id);
  if (!placeId || !/^[A-Za-z0-9_-]{10,}$/.test(placeId)) return { ok: false, reason: "no-place-id" };

  try {
    const res = await fetch(`${apiBase()}/v1/places/${encodeURIComponent(placeId)}?languageCode=${lang}&regionCode=TH`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(`[reviews] ${id}: Places API HTTP ${res.status}`);
      return { ok: false, reason: "upstream" };
    }
    const place = (await res.json()) as RawPlace;
    if (!phoneMatches(place, branch.phoneHref)) {
      console.warn(`[reviews] ${id}: place phone does not match the branch; check the Place ID`);
      return { ok: false, reason: "place-mismatch" };
    }
    const reviews = pickFiveStar(place);
    if (reviews.length < MIN_REVIEWS) return { ok: false, reason: "too-few" };
    return { ok: true, placeName: place.displayName?.text ?? null, placeUri: place.googleMapsUri ?? branch.mapsUrl, reviews };
  } catch (e) {
    console.warn(`[reviews] ${id}: ${e instanceof Error ? e.name : "error"}`);
    return { ok: false, reason: "upstream" };
  }
}

export function getBranchReviews(id: BranchId, lang: "th" | "en"): Promise<ReviewsResult> {
  const k = `${id}:${lang}`;
  const ttl = Number(process.env.GOOGLE_REVIEWS_CACHE_SECONDS) || 0;
  if (ttl > 0) {
    const hit = memo.get(k);
    if (hit && Date.now() - hit.at < ttl * 1000) return Promise.resolve(hit.value);
  }
  const running = inflight.get(k);
  if (running) return running;
  const p = fetchBranch(id, lang)
    .then((v) => {
      if (ttl > 0 && v.ok) memo.set(k, { at: Date.now(), value: v });
      return v;
    })
    .finally(() => inflight.delete(k));
  inflight.set(k, p);
  return p;
}
