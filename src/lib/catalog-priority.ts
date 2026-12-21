// Priority order of the Collection page (/products).
//
//   tier 1  Luxury Brand products (products.luxury_brand = true)
//   tier 2  Fine jewellery & diamond (category "diamond")
//   tier 3  Gold & gold jewellery (category "gold")
//   tier 4  everything else
//
// Inside a tier: products with a featured_rank first (smaller number first),
// then the rest in the existing database order (sort_order). Pure: no network,
// no framework.
//
// Until migration 0006 exists in the database, the two columns are missing and
// the website cannot read them. Then (and only then) a product is treated as
// Luxury Brand when its id or slug is in LUXURY_FALLBACK_IDS, ranked in the
// order of that list. Once the columns exist, the database is the only source.

export type PriorityTier = 1 | 2 | 3 | 4;

/** What the database stores per product (absent = the columns do not exist yet). */
export interface ProductPriority {
  luxuryBrand: boolean;
  featuredRank: number | null;
}

/**
 * Temporary tier-1 list, in display order. Matched by product id or slug from
 * the reference data in src/data (owner-approved brands, 2026-12-14: Cartier,
 * Bvlgari, Chanel, Van Cleef & Arpels, Tiffany & Co., Rolex, Piaget).
 * Delete this list once luxury_brand is set in the database.
 */
export const LUXURY_FALLBACK_IDS: readonly string[] = [
  "kr-001", // Rolex Oyster Perpetual 41
  "kr-v2-014", // Chanel J12 White Ceramic Watch
  "kr-v2-001", // Cartier Fine Jewelry
  "kr-002", // Cartier LOVE Ring
  "kr-v2-009", // Van Cleef Fine Jewelry Set
  "kr-v2-010", // Tiffany T Rose Gold Bangle
  "kr-v2-004", // Bvlgari Circular Diamond Earrings
  "kr-v2-005", // Bvlgari Rose Gold Band Ring
  "kr-v2-013", // Bvlgari Black Ceramic Ring
  "kr-v2-011", // Chanel Diamond Earrings
  "kr-005", // Rosendorff Piaget Diamond Band Ring
];

export interface ResolvedPriority {
  tier: PriorityTier;
  featuredRank: number | null;
}

/** Tier and rank of one product. `stored` is undefined when the columns are not in the database. */
export function resolvePriority(
  id: string,
  slug: string,
  categoryId: string | null,
  stored?: ProductPriority,
): ResolvedPriority {
  let luxury: boolean;
  let featuredRank: number | null;
  if (stored) {
    luxury = stored.luxuryBrand;
    featuredRank = stored.featuredRank;
  } else {
    const at = LUXURY_FALLBACK_IDS.findIndex((x) => x === id || x === slug);
    luxury = at >= 0;
    featuredRank = at >= 0 ? at + 1 : null;
  }
  const tier: PriorityTier = luxury ? 1 : categoryId === "diamond" ? 2 : categoryId === "gold" ? 3 : 4;
  return { tier, featuredRank };
}

export interface PriorityKey {
  priorityTier: PriorityTier;
  featuredRank: number | null;
  /** Index in the database order (sort_order), the final tie-break. */
  position: number;
}

/** Sort comparator: tier, then ranked before unranked (smaller rank first), then database order. */
export function comparePriority(a: PriorityKey, b: PriorityKey): number {
  if (a.priorityTier !== b.priorityTier) return a.priorityTier - b.priorityTier;
  if (a.featuredRank !== null && b.featuredRank !== null && a.featuredRank !== b.featuredRank) {
    return a.featuredRank - b.featuredRank;
  }
  if ((a.featuredRank === null) !== (b.featuredRank === null)) return a.featuredRank === null ? 1 : -1;
  return a.position - b.position;
}
