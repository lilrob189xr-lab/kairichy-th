import type { BranchId } from "@/data/branches";

/**
 * Google Place ID of each branch, for the Google Reviews section.
 *
 * null = not verified yet: that branch shows no reviews. Never guess a Place ID.
 * Verify with `GOOGLE_PLACES_API_KEY=... node scripts/find-place-ids.mjs`, which lists candidates and
 * marks the one whose phone number matches the branch (branches.ts). Paste the verified ID here,
 * or set it in Vercel as GOOGLE_PLACE_ID_FLORESTA / GOOGLE_PLACE_ID_NAKA (env wins over this file).
 *
 * At runtime the API route also checks that the place's phone number matches the branch phone,
 * so a wrong ID shows nothing rather than another business's reviews.
 */
export const reviewPlaceIds: Record<BranchId, string | null> = {
  "kai-richy-floresta": null,
  "richy-gold-naka": null,
};

export const reviewPlaceEnv: Record<BranchId, string> = {
  "kai-richy-floresta": "GOOGLE_PLACE_ID_FLORESTA",
  "richy-gold-naka": "GOOGLE_PLACE_ID_NAKA",
};
