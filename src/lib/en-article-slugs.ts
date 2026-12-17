/**
 * Guides that have an English page (/en/articles/<slug>). Client-safe: slugs only, no article text.
 * Paired with /articles/<slug> by pattern, see src/lib/i18n-routes.ts. Add a slug here only together with its
 * entry in src/data/en-articles.ts. English copy approved by the owner 2026-12-18.
 */
export const EN_ARTICLE_SLUGS: readonly string[] = [
  "how-to-check-real-gold",
  "sell-gold-diamonds-phuket",
  "sell-luxury-watch-phuket",
  "gold-melting-guide",
  "jewelry-care-safety",
];
export const isEnArticleSlug = (slug: string) => EN_ARTICLE_SLUGS.includes(slug);
