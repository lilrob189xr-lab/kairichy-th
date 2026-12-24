// Pure helpers for the Google Reviews feature (no I/O), shared by the API route and unit tests.

/** Review as the browser receives it: only what is displayed, unchanged from Google. */
export interface PublicReview {
  /** Stable identifier from Google Places API (New) `review.name`, or fallback to `reviewUri`. */
  id: string | null;
  rating: number;
  text: string;
  languageCode: string | null;
  publishTime: string | null;
  relativeTime: string | null;
  author: { name: string; uri: string | null; photoUri: string | null };
  reviewUri: string | null;
  flagUri: string | null;
}

export interface BranchReviewsData {
  ok: true;
  placeName: string | null;
  placeUri: string | null;
  /** Place average rating (1-5) as returned by Google; null when Google does not return it. */
  rating: number | null;
  /** Total number of ratings/reviews on Google; null when Google does not return it. */
  userRatingCount: number | null;
  reviews: PublicReview[];
}

export const MIN_REVIEWS = 1;
export const MAX_REVIEWS = 5;

/** Last 9 digits of a Thai phone number (drops +66 / leading 0 and punctuation). */
export const phoneKey = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "").slice(-9);

type LocalizedText = { text?: string; languageCode?: string } | undefined;

export interface RawReview {
  name?: string;
  rating?: number;
  text?: LocalizedText;
  originalText?: LocalizedText;
  publishTime?: string;
  relativePublishTimeDescription?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  googleMapsUri?: string;
  flagContentUri?: string;
}

export interface RawPlace {
  displayName?: { text?: string };
  googleMapsUri?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  reviews?: RawReview[];
}

const httpsOrNull = (u: string | undefined) => (u && /^https:\/\//.test(u) ? u : null);

/**
 * Returns reviews as Google returns them (all star ratings 1-5, NOT filtered to 5 stars),
 * with non-empty text and a named author, in Google's order, up to MAX_REVIEWS (5).
 * Prefers originalText (untranslated as written by the reviewer), falling back to text; never edited.
 */
export function pickReviews(place: RawPlace): PublicReview[] {
  const out: PublicReview[] = [];
  for (const r of place.reviews ?? []) {
    if (typeof r.rating !== "number" || !Number.isFinite(r.rating) || r.rating < 1 || r.rating > 5) continue;
    const t = r.originalText?.text?.trim() ? r.originalText : r.text;
    const name = r.authorAttribution?.displayName?.trim();
    if (!t?.text?.trim() || !name) continue;
    const reviewUri = httpsOrNull(r.googleMapsUri);
    const id = r.name?.trim() || reviewUri;
    out.push({
      id,
      rating: Math.round(r.rating),
      text: t.text,
      languageCode: t.languageCode ?? null,
      publishTime: r.publishTime ?? null,
      relativeTime: r.relativePublishTimeDescription ?? null,
      author: {
        name,
        uri: httpsOrNull(r.authorAttribution?.uri),
        photoUri: httpsOrNull(r.authorAttribution?.photoUri),
      },
      reviewUri,
      flagUri: httpsOrNull(r.flagContentUri),
    });
    if (out.length === MAX_REVIEWS) break;
  }
  return out;
}

/**
 * Deterministic Homepage review selection operating strictly on live reviews returned by Google.
 *
 * - Never filters by star rating, never edits text, never fabricates reviews.
 * - When `approvedIds` contains owner-approved Google review identifiers (`review.id` or `review.reviewUri`),
 *   returns matching live reviews in the owner's approved order.
 * - When `approvedIds` is empty (or none of the approved IDs appear in Google's current response),
 *   falls back to the live reviews Google returned (up to MAX_REVIEWS) in Google's order.
 */
export function selectHomepageReviews(
  reviews: readonly PublicReview[],
  approvedIds: readonly string[],
): { reviews: PublicReview[]; isCuratedSubset: boolean } {
  const cleanedIds = approvedIds.map((id) => id.trim()).filter(Boolean);
  if (cleanedIds.length === 0) {
    return { reviews: [...reviews], isCuratedSubset: false };
  }

  const picked: PublicReview[] = [];
  const seen = new Set<PublicReview>();
  for (const targetId of cleanedIds) {
    const match = reviews.find((r) => !seen.has(r) && (r.id === targetId || r.reviewUri === targetId));
    if (match) {
      seen.add(match);
      picked.push(match);
    }
  }

  if (picked.length === 0) {
    return { reviews: [...reviews], isCuratedSubset: false };
  }
  return { reviews: picked, isCuratedSubset: true };
}

/** True when the place's phone number is the branch's own number (guards against a wrong Place ID). */
export const phoneMatches = (place: RawPlace, branchPhoneHref: string) => {
  const want = phoneKey(branchPhoneHref);
  return want.length === 9 && [place.nationalPhoneNumber, place.internationalPhoneNumber].some((p) => phoneKey(p) === want);
};

/**
 * Place-level rating summary (average rating and total review count) exactly as Google returns it.
 * Each value is null unless Google returns a valid number, so the summary is only shown when available.
 */
export function pickSummary(place: RawPlace): { rating: number | null; userRatingCount: number | null } {
  const rating =
    typeof place.rating === "number" && Number.isFinite(place.rating) && place.rating >= 1 && place.rating <= 5
      ? place.rating
      : null;
  const userRatingCount =
    typeof place.userRatingCount === "number" && Number.isInteger(place.userRatingCount) && place.userRatingCount > 0
      ? place.userRatingCount
      : null;
  return { rating, userRatingCount };
}

/** Quiet summary copy, e.g. TH "4.8 จาก 5 · 120 รีวิวบน Google", EN "4.8 out of 5 · 120 reviews on Google". */
export function formatSummary(rating: number, userRatingCount: number, lang: "th" | "en"): string {
  const avg = rating.toFixed(1);
  const count = userRatingCount.toLocaleString("en-US");
  return lang === "en"
    ? `${avg} out of 5 · ${count} ${userRatingCount === 1 ? "review" : "reviews"} on Google`
    : `${avg} จาก 5 · ${count} รีวิวบน Google`;
}
