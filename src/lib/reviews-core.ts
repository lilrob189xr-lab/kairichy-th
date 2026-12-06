// Pure helpers for the Google Reviews feature (no I/O), shared by the API route and the tests.

/** Review as the browser receives it: only what is displayed, unchanged from Google. */
export interface PublicReview {
  rating: number;
  text: string;
  languageCode: string | null;
  publishTime: string | null;
  relativeTime: string | null;
  author: { name: string; uri: string | null; photoUri: string | null };
  reviewUri: string | null;
  flagUri: string | null;
}

export interface BranchReviews {
  ok: true;
  placeName: string | null;
  placeUri: string | null;
  reviews: PublicReview[];
}

export const MIN_REVIEWS = 2;
export const MAX_REVIEWS = 3;

/** Last 9 digits of a Thai phone number (drops +66 / leading 0 and punctuation). */
export const phoneKey = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "").slice(-9);

type LocalizedText = { text?: string; languageCode?: string } | undefined;
interface RawReview {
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
  reviews?: RawReview[];
}

const httpsOrNull = (u: string | undefined) => (u && /^https:\/\//.test(u) ? u : null);

/**
 * 5-star reviews with text and a named author, in the order Google returned them, at most MAX_REVIEWS.
 * Text is the original (as written by the reviewer), falling back to Google's text field; never edited.
 */
export function pickFiveStar(place: RawPlace): PublicReview[] {
  const out: PublicReview[] = [];
  for (const r of place.reviews ?? []) {
    if (r.rating !== 5) continue;
    const t = r.originalText?.text?.trim() ? r.originalText : r.text;
    const name = r.authorAttribution?.displayName?.trim();
    if (!t?.text?.trim() || !name) continue;
    out.push({
      rating: 5,
      text: t.text,
      languageCode: t.languageCode ?? null,
      publishTime: r.publishTime ?? null,
      relativeTime: r.relativePublishTimeDescription ?? null,
      author: { name, uri: httpsOrNull(r.authorAttribution?.uri), photoUri: httpsOrNull(r.authorAttribution?.photoUri) },
      reviewUri: httpsOrNull(r.googleMapsUri),
      flagUri: httpsOrNull(r.flagContentUri),
    });
    if (out.length === MAX_REVIEWS) break;
  }
  return out;
}

/** True when the place's phone number is the branch's own number (guards against a wrong Place ID). */
export const phoneMatches = (place: RawPlace, branchPhoneHref: string) => {
  const want = phoneKey(branchPhoneHref);
  return want.length === 9 && [place.nationalPhoneNumber, place.internationalPhoneNumber].some((p) => phoneKey(p) === want);
};
