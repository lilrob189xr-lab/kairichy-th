/**
 * Product pages that have an English URL (/en/products/<slug>). Client-safe: no product data, only slugs.
 *
 * A product gets an English page only when all of these hold (checked again on the server, see en-product-page.ts):
 * its slug is listed here, it has an owner-approved English title and description in src/lib/product-seo.ts,
 * it is published, and its English name is owner-confirmed. Anything else stays Thai-only (/en/products/<slug> is a 404).
 * Add a slug here only together with its productSeo entry. Approach "ก" approved by the owner 2026-12-17
 * (no database change). English copy on these pages approved by the owner 2026-12-17 (E-01 to E-16, R-01 to R-06).
 */
export const EN_PRODUCT_SLUGS: readonly string[] = [
  "gold-butterfly-necklace-and-earrings-set",
  "gold-butterfly-necklace-03-earrings-set",
  "selected-gold-diamond-jewelry-set-4-pcs",
  "luxury-gold-gemstone-pearl-jewelry-sets-3-boxes",
  "gold-amulet-frames",
  "gold-diamond-collection-lot",
  "rolex-oyster-perpetual-green",
  "cartier-love-white-gold02",
  "thai-openwork-nak-belt",
  "jubilee-heart-diamond-ring",
  "piaget-multi-row-diamond-ring",
  "flush-set-diamond-gold-ring",
  "solitaire-diamond-gold-ring",
  "lukfook-snake-head-diamond-necklace",
  "panthere-de-cartier-earrings",
  "vintage-silver-cutlery-set",
  "diamond-jewelry-collection-set",
  "gold-solitaire-pave-ring",
  "cartier-love-ring-18k",
  "oval-halo-diamond-ring",
  "bvlgari-diamond-drop-earrings",
  "bvlgari-bzero1-ring",
  "jubilee-halo-diamond-necklace",
  "van-cleef-alhambra",
  "tiffany-t-wire-bracelet",
  "cc-diamond-stud-earrings",
  "vintage-solitaire-diamond-ring",
  "rose-gold-ceramic-rings-pair",
  "chanel-j12-white-diamond",
];

const listed = new Set(EN_PRODUCT_SLUGS);
export const isEnProductSlug = (slug: string) => listed.has(slug);
