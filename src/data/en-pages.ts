/**
 * English SEO copy for the four English pages (/en, /en/we-buy, /en/locations, /en/services/x-ray).
 * DRAFT: awaiting owner approval before production. British English throughout.
 *
 * Rules: only facts already on the site (branches.ts, services.ts, webuy.ts, the Thai pages). No prices, no price or
 * valuation guarantees, no new services. Thai text lives in the page components and is not changed by this file.
 */

export interface PageSeo {
  title: string;        // <title> (absolute, already ends with the brand)
  description: string;  // meta description, ~150-160 characters
  ogImage: { src: string; width: number; height: number; alt: string };
  keywords: { primary: string; secondary: string[] }; // documentation only: not rendered (Google ignores meta keywords)
}

export const homeEn = {
  seo: {
    title: "KAI RICHY | Jewellery Store in Phuket – Gold & Diamonds",
    description:
      "Discover fine jewellery, gold and diamond jewellery at KAI RICHY, a jewellery store in Phuket with branches at Central Phuket Floresta and Naka Market.",
    ogImage: { src: "/images/branches/CEBE7D37.jpg", width: 1320, height: 982, alt: "KAI RICHY jewellery display counter at Central Phuket Floresta" },
    keywords: {
      primary: "jewellery store Phuket",
      secondary: ["fine jewellery Phuket", "diamond jewellery Phuket", "gold and diamonds Phuket", "Central Phuket Floresta jewellery"],
    },
  } satisfies PageSeo,
  heroAlt: "Jewellery boutique interior in emerald green and champagne brass (illustration)",
  h1: "Fine Jewellery, Gold & Diamonds in Phuket",
  lead:
    "KAI RICHY is a jewellery store in Phuket for diamond and gold jewellery, with precious-metal services, at two branches: Central Phuket Floresta and Naka Market.",
  ctaCollection: "Explore the Collection",
  ctaBranches: "Visit Our Branches",
  storyH2: "Considered Jewellery, Personal Care",
  storyBody:
    "KAI RICHY presents a considered selection of diamond jewellery, gold and fine jewellery, complemented by precious-metal services. Visit our boutique on the 3rd floor of Central Phuket Floresta, or RICHY GOLD at Naka Market, for personal advice.",
  storyCta: "Our Story",
  categoriesH2: "Explore the Collection by Category",
  categoriesLink: "All Categories",
  selectedH2: "Selected Pieces",
  selectedCta: "View the Full Collection",
  weBuyBody:
    "Thinking of selling gold, diamonds, jewellery or a luxury watch? KAI RICHY buys a wide range of valuables in Phuket. Tell us about your piece on LINE, or ask at either branch.",
  weBuyCta: "Sell to KAI RICHY",
  weBuyXrayLink: "X-Ray precious metal testing",
  storesH2: "Inside Our Phuket Stores",
  tags: { naka: "RICHY GOLD, Naka Market", storefront: "RICHY GOLD Storefront", counter: "Naka Market Counter" },
  branchesH2: "Visit Us in Phuket",
};

export const weBuyEn = {
  seo: {
    title: "Sell Gold, Diamonds & Luxury Watches in Phuket | KAI RICHY",
    description:
      "Sell gold, diamond jewellery and luxury watches such as Rolex in Phuket. KAI RICHY offers on-site valuation and X-Ray precious metal testing. Enquire on LINE.",
    ogImage: { src: "/images/branches/636A36E8.jpg", width: 924, height: 1466, alt: "RICHY GOLD storefront at Naka Market, Phuket" },
    keywords: {
      primary: "sell gold Phuket",
      secondary: ["sell diamonds Phuket", "sell Rolex Phuket", "sell luxury watches Phuket", "jewellery buyer Phuket"],
    },
  } satisfies PageSeo,
  eyebrow: "We Buy",
  display: "WE BUY",
  h1: "Sell Gold, Diamonds & Luxury Watches in Phuket",
  lead:
    "KAI RICHY buys gold, diamond jewellery, gemstones and pre-owned luxury watches. Tell us about your piece on LINE, or visit a branch for an on-site valuation.",
  ctaLine: "Enquire on LINE",
  ctaBranches: "Find a Branch",
  /** Search-intent headings for the three owner-approved buying categories (body lists come from services.ts). */
  categories: {
    "diamond-fine-jewelry": { title: "Sell Diamonds & Fine Jewellery" },
    "gold-precious-metals": { title: "Sell Gold & Precious Metals" },
    "luxury-watches": {
      title: "Sell Your Luxury Watch",
      intro:
        "We buy pre-owned luxury watches from leading brands, including Rolex, Patek Philippe, Audemars Piguet and TAG Heuer, with or without the full set of accessories.",
    },
  } as Record<string, { title: string; intro?: string }>,
  stepsLabel: "How It Works",
  stepsH2: "How Selling Works",
  faqH2: "Selling to KAI RICHY: Frequently Asked Questions",
  faqLinks: {
    testing: { href: "/en/services/x-ray", label: "About X-Ray precious metal testing" },
    branches: { href: "/en/locations", label: "Addresses, opening hours and maps" },
  },
};

export const locationsEn = {
  seo: {
    title: "Jewellery & Gold Shop Branches in Phuket | KAI RICHY",
    description:
      "Visit KAI RICHY at Central Phuket Floresta (3rd floor, opposite Boots) or RICHY GOLD at Naka Market. Addresses, opening hours, phone numbers and directions.",
    ogImage: { src: "/images/branches/9314B702.jpg", width: 1108, height: 1477, alt: "Inside the KAI RICHY boutique at Central Phuket Floresta" },
    keywords: {
      primary: "jewellery Central Phuket Floresta",
      secondary: ["gold shop Phuket", "jewellery shop Phuket", "RICHY GOLD Naka Market", "jewellery store opening hours Phuket"],
    },
  } satisfies PageSeo,
  eyebrow: "Our Branches",
  h1: "Our Jewellery & Gold Shops in Phuket",
  lead:
    "Find our jewellery boutique on the 3rd floor of Central Phuket Floresta, and our gold shop, RICHY GOLD, at Naka Market. Both branches are open daily and offer X-Ray precious metal testing.",
  related: [
    { href: "/en/we-buy", label: "Sell gold, diamonds or watches" },
    { href: "/en/services/x-ray", label: "X-Ray precious metal testing" },
  ],
  xrayLink: "About the service",
  jsonLdNames: { "kai-richy-floresta": "KAI RICHY – Central Phuket Floresta", "richy-gold-naka": "RICHY GOLD – Naka Market" } as Record<string, string>,
};

export const xrayEn = {
  seo: {
    title: "X-Ray Precious Metal Testing in Phuket | KAI RICHY",
    description:
      "Non-destructive X-Ray inspection of precious metals at KAI RICHY in Phuket, available at both branches: Central Phuket Floresta and RICHY GOLD, Naka Market.",
    ogImage: { src: "/images/services/xray-machine.jpg", width: 1108, height: 1477, alt: "X-Ray precious metal testing machine at KAI RICHY, Phuket" },
    keywords: {
      primary: "precious metal testing Phuket",
      secondary: ["X-Ray inspection Phuket", "non-destructive precious metal testing", "X-Ray metal testing Central Phuket Floresta"],
    },
  } satisfies PageSeo,
  eyebrow: "X-Ray Inspection",
  h1: "Precious Metal Testing in Phuket",
  lead: "X-Ray inspection of precious metals that does not damage your piece, for added peace of mind.",
  aboutLabel: "About the Service",
  aboutH2: "X-Ray Inspection at Both Branches",
  aboutBody: [
    "KAI RICHY offers precious metal testing with an X-Ray machine. The inspection is non-destructive, so your piece is tested without being damaged.",
    "The service is available at our boutique in Central Phuket Floresta (KAI RICHY) and at RICHY GOLD, Naka Market. For details, ask us on LINE or call either branch.",
  ],
  ctaLine: "Enquire on LINE",
  ctaWeBuy: "Sell Gold & Diamonds",
  branchesLabel: "Branches",
  branchesH2: "Where to Find X-Ray Testing in Phuket",
  branchesLink: "Addresses, opening hours and maps for both branches",
};
