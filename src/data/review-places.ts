import type { BranchId } from "@/data/branches";

/**
 * Confirmed Google Place ID of each KAI RICHY branch, for the Google Reviews section.
 *
 * Environment variables GOOGLE_PLACE_ID_FLORESTA / GOOGLE_PLACE_ID_NAKA override these defaults if set.
 * At runtime the server-side API route also checks that the place's phone number matches the branch phone
 * (branches.ts), so a mismatched Place ID shows nothing rather than another business's reviews.
 */
export const reviewPlaceIds: Record<BranchId, string> = {
  "kai-richy-floresta": "ChIJwfImlSYxUDARgsVum_1S_4M",
  "richy-gold-naka": "ChIJiQxQ6tcxUDARjOHDpoo_qoc",
};

export const reviewPlaceEnv: Record<BranchId, string> = {
  "kai-richy-floresta": "GOOGLE_PLACE_ID_FLORESTA",
  "richy-gold-naka": "GOOGLE_PLACE_ID_NAKA",
};

/**
 * Owner-approved Google review identifiers for Homepage "Selected Customer Reviews".
 *
 * Each entry must be an exact Google review resource name (e.g. "places/<placeId>/reviews/<reviewId>")
 * or the review's exact Google Maps URI returned by Places API (New), chosen by the owner based on
 * content, relevance to services, and usefulness to customers — NOT filtered by star rating.
 *
 * While empty (before the owner reviews live Google data and approves a list), the Homepage panel
 * deterministically displays the reviews returned by Google (up to the Places API limit of 5) in
 * Google's order, with no star-rating filter.
 */
export const homepageSelectedReviewIds: Record<BranchId, readonly string[]> = {
  "kai-richy-floresta": [],
  "richy-gold-naka": [],
};
