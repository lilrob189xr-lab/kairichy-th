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
