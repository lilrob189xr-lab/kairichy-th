/**
 * English SEO copy for the English pages (/en, /en/we-buy, /en/locations, /en/services/x-ray, /en/about, /en/contact,
 * /en/products, /en/services, /en/services/gold-melting, /en/services/consignment, /en/richy-gold, /en/pawn-ticket).
 * British English throughout. Each page's approval status is noted in its route file (src/app/en/.../page.tsx).
 * Every English page is owner-approved: /en/about 2026-12-08; all others 2026-12-17 (/en, /en/we-buy, /en/locations,
 * /en/services/x-ray and /en/contact after the review of 137 lines). New copy must be marked DRAFT until approved.
 *
 * Rules: only facts already on the site (branches.ts, services.ts, webuy.ts, the Thai pages). No buying prices, no price
 * or valuation guarantees, no new services; service fees only as confirmed by the shop (X-Ray and melting, 2026-12-26). Thai text lives in the page components and is not changed by this file.
 * FAQ answers translate the Thai FAQ in webuy.ts / service-faq.ts (same facts, nothing added).
 */

import type { FaqGroup } from "@/components/brand/FaqSection";
import { getBranch } from "./branches";

const fl = getBranch("kai-richy-floresta");
const nk = getBranch("richy-gold-naka");

export interface PageSeo {
  title: string;        // <title> (absolute, already ends with the brand)
  description: string;  // meta description, ~150-160 characters
  ogImage: { src: string; width: number; height: number; alt: string };
  keywords: { primary: string; secondary: string[] }; // documentation only: not rendered (Google ignores meta keywords)
}

export const homeEn = {
  seo: {
    title: "KAI RICHY | Premium Jewelry Store in Phuket – Gold & Diamonds",
    description:
      "KAI RICHY is a premium jewelry store in Phuket for gold and diamonds, with two branches: KAI RICHY at Central Phuket Floresta and RICHY GOLD at Naka Market.",
    ogImage: { src: "/images/branches/CEBE7D37.jpg", width: 1320, height: 982, alt: "KAI RICHY jewellery display counter at Central Phuket Floresta" },
    keywords: {
      primary: "jewellery store Phuket",
      secondary: ["fine jewellery Phuket", "diamond jewellery Phuket", "gold and diamonds Phuket", "Central Phuket Floresta jewellery"],
    },
  } satisfies PageSeo,
  heroAlt: "Jewellery boutique interior in emerald green and champagne brass (illustration)",
  h1: "Fine Jewellery, Gold & Diamonds in Phuket",
  lead:
    "KAI RICHY is a jewellery store in Phuket offering diamond and gold jewellery alongside precious-metal services, at two branches: Central Phuket Floresta and Naka Market.",
  ctaCollection: "Explore the Collection",
  ctaBranches: "Visit Our Branches",
  storyH2: "Considered Jewellery, Personal Care",
  storyBody:
    "KAI RICHY presents a considered selection of diamond jewellery, gold and fine jewellery, complemented by precious-metal services. Visit our boutique on the 3rd floor of Central Phuket Floresta, or RICHY GOLD at Naka Market, for personal advice.",
  storyCta: "Our Story",
  videoTitle: "Meet KAI RICHY through its founder's story",
  videoByline: "Khun Kai — Founder of KAI RICHY",
  videoPlay: "Play the video with sound",
  videoPause: "Pause the video",
  videoMute: "Mute",
  videoUnmute: "Turn sound on",
  videoReplay: "Play again",
  videoError: "The video could not be loaded.",
  videoOpenFile: "Open the video file",
  categoriesH2: "Explore the Collection by Category",
  categoriesLink: "All Categories",
  selectedH2: "Selected Pieces",
  selectedCta: "View the Full Collection",
  // Owner-approved 2026-12-17 (review H-13, H-28): English eyebrow labels, so they no longer repeat the H2 beneath them.
  // The Thai home page keeps "Gold Price Reference" and "We Buy".
  goldPriceLabel: "Thai Gold Market",
  weBuyLabel: "Buying Service",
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
    title: "Jewelry Buying Services Phuket: Sell Diamonds & Gold | KAI RICHY",
    description:
      "Sell diamonds, gold, jewelry and luxury watches such as Rolex in Phuket. KAI RICHY offers on-site valuation and X-Ray precious metal testing. Enquire on LINE.",
    ogImage: { src: "/images/branches/4329AD16.jpg", width: 1477, height: 1108, alt: "Inside RICHY GOLD at Naka Market, Phuket" },
    keywords: {
      primary: "sell gold Phuket",
      secondary: ["sell diamonds Phuket", "sell Rolex Phuket", "sell luxury watches Phuket", "jewellery buyer Phuket"],
    },
  } satisfies PageSeo,
  eyebrow: "We Buy",
  display: "WE BUY",
  h1: "Sell Gold, Diamonds & Luxury Watches in Phuket",
  lead:
    "KAI RICHY buys gold, diamond jewellery, gemstones, pre-owned luxury watches and old coins in Phuket. Tell us about your piece on LINE, or visit a branch for an on-site valuation.",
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
  steps: [
    { no: "01", title: "Tell us about your piece", text: "Contact us on LINE or by phone and let us know what you would like to sell." },
    { no: "02", title: "Choose a branch", text: "Find the address, opening hours and map for each branch on our Branches page." },
    { no: "03", title: "On-site valuation", text: "Bring your piece to the branch for an on-site valuation. Ask the branch for further details." },
  ],
  faq: [
    {
      title: "What we buy",
      items: [
        {
          q: "What does KAI RICHY buy?",
          a: ["KAI RICHY buys gold, diamond jewellery, luxury branded jewellery, rings, necklaces and bracelets, gemstones and precious stones, luxury watches, Buddhist amulets and amulet frames, old coins, as well as other items."],
        },
        {
          q: "Where can I sell diamonds or a diamond ring in Phuket?",
          a: [
            "KAI RICHY buys genuine diamond jewellery, diamond rings, loose diamonds and old diamonds, with or without a certificate, including pieces bought from other shops.",
            `We have two branches in Phuket: the 3rd floor of Central Phuket Floresta and Naka Market. Please contact the branch before you visit (${fl.phoneDisplay} / ${nk.phoneDisplay}) or ask us on LINE.`,
          ],
        },
        {
          q: "Do you buy pre-owned luxury watches in Phuket?",
          a: [
            "Yes. The brands we buy are ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET (AP) and TAG HEUER, with or without the full set of accessories.",
            "Send photos of your watch on LINE for an initial estimate, without opening the watch. The final price depends on inspection of the actual watch.",
          ],
        },
        {
          // Trade-in: translates the Thai FAQ in webuy.ts (owner-approved wording, 2026-12-08). No rates or terms.
          q: "Do you accept gold, diamonds and watches as trade-ins?",
          // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
          a: ["Yes. KAI RICHY accepts gold, diamonds and watches as trade-ins at both branches. No receipt or warranty card is needed: just bring the piece to a branch."],
        },
        {
          q: "Do you buy old coins?",
          a: ["Yes. Please send details or photos of the coins on LINE, or call the branch before you visit."],
        },
        {
          q: "My piece is not listed. Can I still ask?",
          a: ["Yes. We also buy other items. If you are not sure whether we buy your piece, please send us the details on LINE or call a branch directly."],
        },
      ],
    },
    {
      title: "Valuation",
      items: [
        // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
        { q: "Do you offer valuations?", a: ["Yes. On-site valuation is free, and there is no charge if you decide not to sell. If you are bringing a large number of items (about 6-10 or more), please contact the branch before you visit."] },
        {
          q: "Do you offer precious metal testing?",
          a: ["Yes. Both branches offer non-destructive precious metal testing with an X-Ray machine."],
          link: { href: "/en/services/x-ray", label: "About X-Ray precious metal testing" },
        },
        { q: "Do you show buying prices online?", a: ["No. Every piece is different, so buying prices are not shown on this website. Please contact a branch about the piece you would like to sell."] },
        {
          q: "What documents do I need, how am I paid, and how long does it take?",
          // ID card confirmed by the shop 2026-12-26; passport or driving licence, payment and timing confirmed 2027-01-02.
          // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
          a: [
            "To sell to the shop you need only your Thai national ID card. Foreign customers can use a passport or a driving licence.",
            "You can be paid in cash or by bank transfer, whichever suits you. Most customers are paid by transfer.",
            "A sale takes no more than 10 minutes.",
          ],
        },
      ],
    },
    {
      title: "Branches & contact",
      items: [
        {
          q: "How can I contact you before visiting a branch?",
          a: [
            "Contact us on LINE, or call a branch directly.",
            `Central Phuket Floresta branch (${fl.brandName}): ${fl.phoneDisplay}`,
            `Naka Market branch (${nk.brandName}): ${nk.phoneDisplay}`,
          ],
        },
        {
          q: "Where are the branches and when are they open?",
          a: [
            `${fl.brandName}: ${fl.locationNoteEn}. ${fl.hoursEn}.`,
            `${nk.brandName}: Naka Market. ${nk.hoursEn}.`,
          ],
        },
        {
          q: "Which branch should I visit?",
          // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
          a: ["Both branches buy the same types of item, so visit whichever branch suits you."],
        },
      ],
    },
    {
      title: "Other services",
      items: [
        { q: "Do you offer gold melting?", a: [`Yes. Gold melting is available only at the Naka Market branch (${nk.brandName}). Call ${nk.phoneDisplay}.`] },
        {
          q: "Can I order or pay through the website?",
          a: ["No. This website is for browsing KAI RICHY's collection and information only. There is no online ordering or payment. If a piece or service interests you, please ask on LINE or call a branch."],
        },
      ],
    },
  ] satisfies FaqGroup[],
};

export const locationsEn = {
  seo: {
    title: "Diamond Shop & Jewelry Store in Phuket | KAI RICHY",
    description:
      "Two branches in Phuket: KAI RICHY at Central Phuket Floresta (3rd floor, opposite Boots) and RICHY GOLD at Naka Market. Addresses, hours, phones and directions.",
    ogImage: { src: "/images/about/brand-sign.jpg", width: 2048, height: 1365, alt: "Kai Richy Diamond logo sign at the KAI RICHY storefront" },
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
  jsonLdNames: { "kai-richy-floresta": "KAI RICHY – Central Phuket Floresta", "richy-gold-naka": "RICHY GOLD – Naka Market" } as Record<string, string>,
};

export const contactEn = {
  seo: {
    title: "Contact KAI RICHY | Jewellery & Gold Shop in Phuket",
    description:
      "Contact KAI RICHY at Central Phuket Floresta or RICHY GOLD at Naka Market in Phuket: LINE, telephone, Facebook and directions.",
    // Same branded share image as the Thai contact page (no approved contact-specific photo).
    // Owner-approved 2026-12-17 (review C-03): brand written "Kai Richy Diamond", as on the logo artwork and /en/locations.
    ogImage: { src: "/images/brand/og-default.jpg", width: 1200, height: 630, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" },
    keywords: {
      primary: "contact KAI RICHY Phuket",
      secondary: ["jewellery shop Phuket contact", "RICHY GOLD Naka Market phone", "KAI RICHY LINE"],
    },
  } satisfies PageSeo,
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
    // Fees confirmed by the shop and English approved 2026-12-26.
    "X-Ray gold purity testing is free for the first 3 items per customer per visit, then 100 THB per item from the 4th item.",
  ],
  ctaLine: "Enquire on LINE",
  ctaWeBuy: "Sell Gold & Diamonds",
  branchesLabel: "Branches",
  branchesH2: "Where to Find X-Ray Testing in Phuket",
  branchesLink: "Addresses, opening hours and maps for both branches",
  faqH2: "X-Ray Testing: Frequently Asked Questions",
  faq: [
    {
      items: [
        {
          q: "Where can I check whether gold is genuine in Phuket?",
          a: [
            "KAI RICHY offers precious metal testing with an X-Ray machine at both branches in Phuket.",
            `Central Phuket Floresta branch (${fl.brandName}): ${fl.locationNoteEn}. ${fl.hoursEn}. Tel. ${fl.phoneDisplay}`,
            `Naka Market branch (${nk.brandName}): ${nk.hoursEn}. Tel. ${nk.phoneDisplay}`,
          ],
        },
        {
          q: "Will X-Ray testing damage my piece?",
          a: ["No. The inspection is non-destructive: there is no scratching, cutting or chemical solutions applied to the gold."],
          // Owner-approved 2026-12-17 (review X-16, owner decision C): "chemical solutions" follows the Thai "น้ำยา"; was "acid".
        },
        {
          q: "Can you test gold jewellery and other jewellery?",
          // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
          a: ["The X-Ray machine tests metals only, covering 74 elements. It cannot test diamonds or gemstones."],
        },
        {
          q: "Is there a fee, and do I need an appointment?",
          // Fees confirmed by the shop and English approved 2026-12-26.
          a: [
            "X-Ray gold purity testing is free for the first 3 items per customer per visit, then 100 THB per item from the 4th item.",
            // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
            "No appointment is needed. Just walk in to the branch.",
            // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
            "A quick check takes about 30-60 seconds per item. With cleaning and testing at several points, it takes about 3-5 minutes per item.",
          ],
        },
        {
          // Facts confirmed by the shop and English approved 2026-12-26.
          q: "How is the fee worked out if I bring more than 3 items?",
          a: [
            "You pay only from the 4th item, at 100 THB per item. The first 3 items are free per customer per visit.",
            "Example: for 5 items in one visit, 3 are free and 2 are charged, 200 THB in total.",
          ],
        },
      ],
    },
  ] satisfies FaqGroup[],
};

/* About (Our Story): owner-approved translation (2026-12-08). Body text sits beside the Thai in AboutPage.tsx. */
export const aboutEn = {
  seo: {
    title: "Our Story | KAI RICHY",
    description:
      "The story of KAI RICHY: more than ten years of trust, from the determination of founder Khun Kai to two branches in Phuket, carried forward by her daughter Khun Bee.",
    ogImage: { src: "/images/about/brand-sign.jpg", width: 2048, height: 1365, alt: "Kai Richy Diamond logo sign at the KAI RICHY storefront" },
    keywords: { primary: "KAI RICHY story", secondary: ["family jewellery business Phuket", "KAI RICHY founder"] },
  } satisfies PageSeo,
  ownerH2: "In the Owner’s Words",
  ownerBody:
    "Khun Kai, founder of KAI RICHY, tells the story of KAI RICHY and its two branches in Phuket: KAI RICHY at Central Phuket Floresta and RICHY GOLD at Naka Market.",
  journeyLabel: "The growth of KAI RICHY",
  familyCaption:
    "From left: Khun Bee (pink), Khun Kai (green) and Khun Kan, the eldest daughter (floral dress) — two generations of the family who built and carry on KAI RICHY.",
};

// Shared by the pages below: the same branded share image as their Thai pages (no approved page-specific photo).
const brandShareImage = {
  src: "/images/brand/og-default.jpg", width: 1200, height: 630,
  // 2026-12-17 (owner decision B): brand written "Kai Richy Diamond", as on the logo artwork; was "KAI RICHY Diamond".
  alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value",
};

/**
 * /en/products (Collection). Approved by the owner 2026-12-17 (copy unchanged from the draft).
 * Translates the Thai page's own title, description and lead (app/(th)/products/page.tsx). Product names are not
 * translated here: cards show name_en from the database where the owner entered one, otherwise the Thai name.
 */
export const productsEn = {
  seo: {
    title: "Luxury Jewelry Collection in Phuket | KAI RICHY",
    description:
      "Browse the KAI RICHY luxury jewelry collection of diamonds, gold and more in Phuket. Enquire about any piece on LINE or call our branches.",
    ogImage: brandShareImage,
    keywords: {
      primary: "jewellery collection Phuket",
      secondary: ["gold jewellery Phuket", "diamond jewellery Phuket", "KAI RICHY collection"],
    },
  } satisfies PageSeo,
  breadcrumb: "Collection",
  h1: "Jewellery Collection",
  lead: "Browse the KAI RICHY jewellery collection. For details on any piece, enquire on LINE or call a branch.",
};

/**
 * /en/services (Our Services overview). Approved by the owner 2026-12-17 (copy unchanged from the draft).
 * New English lines only: the SEO copy, the buying overview (translates the Thai lines in components/pages/ServicesPage.tsx,
 * which summarise the owner-approved lists in services.ts) and two button labels. Everything else on the page is the
 * English text already in services.ts. No prices, rates or valuation guarantees.
 */
export const servicesEn = {
  seo: {
    title: "Jewelry & Gold Services in Phuket | KAI RICHY",
    description:
      "KAI RICHY services in Phuket: buying and trade-ins, X-Ray gold testing, gold melting at RICHY GOLD, consignment, and jewelry care and repair.",
    ogImage: brandShareImage,
    keywords: {
      primary: "jewellery services Phuket",
      secondary: ["gold testing Phuket", "X-Ray gold testing Phuket", "gold melting Phuket", "jewellery repair Phuket", "consignment Phuket"],
    },
  } satisfies PageSeo,
  enquireLine: "Enquire on LINE",
  callBranch: "Call a branch",
  // Facts confirmed by the shop and English approved 2026-12-26.
  faqH2: "Our Services: Frequently Asked Questions",
  faq: [
    {
      items: [
        {
          q: "Which branch repairs jewellery?",
          a: [
            "Both branches repair jewellery. Bring your piece to a branch and we will assess the cost.",
            // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
            "Cleaning, cutting and joining, and resizing take about 7 days. Plating takes no more than 3 days.",
            `Central Phuket Floresta branch (${fl.brandName}): ${fl.hoursEn}. Tel. ${fl.phoneDisplay}`,
            `Naka Market branch (${nk.brandName}): ${nk.hoursEn}. Tel. ${nk.phoneDisplay}`,
          ],
        },
        {
          q: "Which branch offers jewellery design and ring resizing?",
          a: [
            // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
            `Jewellery design is available only at the Naka Market branch (${nk.brandName}). ${nk.hoursEn}. Tel. ${nk.phoneDisplay}`,
            "Ring resizing is available at both branches.",
          ],
        },
      ],
    },
  ] satisfies FaqGroup[],
  buying: {
    title: "Buying and Trade-ins: Gold, Diamonds & Luxury Watches",
    intro: "Everything we buy, the brands we accept and the full details are on our We Buy page.",
    summary: {
      "diamond-fine-jewelry": "Genuine diamond jewellery, loose diamonds, old diamonds, coloured gemstones and other precious stones.",
      "gold-precious-metals": "Gold jewellery, gold bars, old and damaged gold, as well as Nak (rose-gold alloy), silver and platinum.",
      "luxury-watches": "High-end luxury watches such as Rolex, Patek Philippe and Audemars Piguet.",
    } as Record<string, string>,
    more: "See full details on buying and trade-ins for gold, diamonds and luxury watches in Phuket",
  },
};

/**
 * /en/services/gold-melting. Approved by the owner 2026-12-17 (review G-01 to G-19, copy unchanged).
 * Translates the Thai page and meltingFaq (src/data/service-faq.ts): same facts, nothing added. Naka branch only.
 */
export const meltingEn = {
  seo: {
    title: "Gold Melting Service in Phuket | RICHY GOLD, Naka Market",
    description:
      "Gold melting in Phuket at RICHY GOLD, Naka Market: what gold melting is, which branch offers it and common questions. Call 082-974-4242 or ask on LINE.",
    ogImage: brandShareImage, // same branded share image as the Thai page
    keywords: { primary: "gold melting Phuket", secondary: ["gold melting service Phuket", "RICHY GOLD Naka Market", "melt old gold Phuket"] },
  } satisfies PageSeo,
  eyebrow: "Gold Melting",
  h1: "Gold Melting in Phuket",
  lead:
    "Gold melting uses high heat to melt gold and recast it as a bar or nugget, combining old or damaged gold into a single piece and showing its true gold content. The service is available only at RICHY GOLD, Naka Market.",
  ctaLine: "Enquire on LINE",
  ctaCall: "Call the Branch",
  aboutLabel: "About the Service",
  aboutH2: "Available Only at RICHY GOLD, Naka Market",
  aboutBody: [
    "KAI RICHY offers gold melting, provided only at our RICHY GOLD branch at Naka Market, Phuket.",
    "For details, ask us on LINE or call the branch.",
  ],
  ctaAll: "All Services",
  branchLabel: "Branch",
  branchH2: "Branch Offering Gold Melting",
  faqH2: "Gold Melting: Frequently Asked Questions",
  faq: [
    {
      items: [
        {
          q: "Where can I have gold melted in Phuket?",
          a: [
            `KAI RICHY's gold melting service is at the RICHY GOLD branch, Naka Market: ${nk.addressEn}`,
            `${nk.hoursEn}. Tel. ${nk.phoneDisplay}`,
          ],
        },
        {
          q: "Can I have gold melted at the Central Phuket Floresta branch?",
          a: ["No. Gold melting is available only at the Naka Market branch. The Central Phuket Floresta branch offers precious metal testing with an X-Ray machine."],
        },
        {
          q: "Can I sell my gold to the shop after it is melted?",
          // DRAFT 2027-01-02: English not yet approved by the owner (shop answers 2027-01-02).
          a: ["Yes. You can sell your gold to the shop straight after melting, and agree the details at the branch. See the types of gold we buy on our We Buy page."],
          link: { href: "/we-buy#gold-precious-metals", label: "Gold & precious metals we buy" },
        },
        {
          q: "How long does it take, and how much does it cost?",
          // DRAFT 2026-12-27: English not yet approved by the owner. Same facts as meltingFaq (no fee shown).
          a: [
            "General gold jewellery or small quantities take about 10–20 minutes.",
            "Several pieces, larger quantities, or gold that needs extra sorting or refining may take from 30 minutes to several hours.",
            `The fee depends on the piece. Please call ${nk.phoneDisplay} to ask.`,
          ],
        },
      ],
    },
  ] satisfies FaqGroup[],
};

/**
 * /en/services/consignment. Approved by the owner 2026-12-17 (review N-01 to N-29). At the owner's request
 * "or passport" was added wherever the original national ID card is named (foreign customers may use a passport).
 * Translates src/data/consignment.ts (owner-confirmed terms 2026-12-08). Never add amounts, fee rates, sale times or any
 * promise of a price or return, and never call it pawning.
 * Watches: the owner confirmed on 2026-12-17 that luxury watches of other brands are accepted as well as Rolex, so the
 * English page says "luxury watches" (no brand list). The box-and-papers requirement applies to every brand (owner, 2026-12-17). The Thai page and consignment.ts still say Rolex (not changed here).
 */
export const consignmentEn = {
  seo: {
    title: "Consign Gold, Diamonds & Luxury Watches in Phuket | KAI RICHY",
    description:
      "Consign gold, diamonds and luxury watches on a month-to-month contract, and be paid the agreed net amount once your item sells. At both KAI RICHY branches in Phuket.",
    ogImage: brandShareImage, // same branded share image as the Thai page
    keywords: { primary: "consignment Phuket", secondary: ["consign gold Phuket", "consign luxury watch Phuket", "sell diamonds on consignment Phuket"] },
  } satisfies PageSeo,
  h1: "Consign Gold, Diamonds & Luxury Watches",
  lead:
    "Leave your gold, diamonds or luxury watch with us to sell on your behalf, and be paid the agreed net amount once it sells. Available at both of our branches in Phuket.",
  ctaLine: "Enquire on LINE",
  call: "Call",
  assetsH2: "Items We Accept for Consignment",
  assetsIntro: "We accept three types of item for consignment. Every item is inspected and valued at the branch before we accept it.",
  // Same order and rows as consignment.ts assets (gold, diamonds, watches).
  assets: [
    { title: "Gold", rows: [
      { k: "Inspection", v: "Non-destructive X-Ray testing at the branch" },
      { k: "Valuation", v: "Valued at the branch before consignment" },
    ] },
    { title: "Diamonds", rows: [
      { k: "Inspection", v: "Inspected at the branch before consignment" },
      { k: "Valuation", v: "Valued at the branch" },
    ] },
    { title: "Luxury Watches", rows: [
      { k: "Requirement", v: "Complete set: box and papers" },
      { k: "Assessment", v: "Based on the model and condition of the watch" },
      { k: "Valuation", v: "Inspected and valued at the branch before consignment" },
    ] },
  ],
  highlights: ["Valued at the branch", "Inspected before consignment", "Original national ID card or passport", "Month-to-month contract"],
  notAccepted: "We do not accept designer handbags for consignment.",
  stepsLink: "See how it works",
  terms: {
    title: "Contract Terms", // the eyebrow above already reads "Monthly Contract"
    intro: "Consignment runs on a month-to-month contract. The net amount and the service fee are agreed before the contract is made.",
    contractTitle: "Contract period",
    contract: [
      "Month-to-month contract, minimum one month",
      "If the item has not sold when the contract ends, you can renew it month by month",
    ],
    paymentTitle: "Fees and payment",
    payment: [
      "A service fee at the agreed rate when the item sells, or an agreed monthly care fee",
      "You are paid for the item once the shop has sold it, at the agreed net amount",
    ],
    documentsTitle: "Documents required",
    documents: ["The consignor's original national ID card or passport"],
  },
  stepsH2: "How Consignment Works",
  steps: [
    { title: "Contact a branch", body: "Ask on LINE or call either branch, then bring your item and your original national ID card or passport to the shop." },
    { title: "Inspection and valuation", body: "The shop inspects and values your item at the counter." },
    { title: "Agree and sign", body: "Agree the net amount and the service fee, then sign a month-to-month contract (minimum one month)." },
    { title: "We sell your item", body: "The shop offers your item for sale. If it has not sold when the contract ends, you can renew month by month." },
    { title: "Paid once it sells", body: "You receive the agreed net amount once the shop has sold your item." },
  ],
  branchLabel: "Branches",
  branchH2: "Available at Both Branches",
  branchesLink: "Addresses, opening hours and maps for both branches",
  noteLabel: "Terms of service:",
  disclaimer:
    "The shop inspects and values every item before accepting it for consignment. The net amount, service fee and terms are as agreed in each customer's contract.",
};

/**
 * /en/richy-gold. Approved by the owner 2026-12-18 (review RG-01 to RG-46, decisions D1 to D5).
 * Translates the Thai page (src/app/(th)/richy-gold/page.tsx): same facts, nothing added. Gold melting is Naka only.
 * D1: consignment lists "luxury watches" (as /en/services/consignment); D2: "processing", not "refining".
 */
export const richyGoldEn = {
  seo: {
    title: "Gold Melting, Naka Market Phuket | RICHY GOLD by KAI RICHY",
    description:
      "RICHY GOLD at Naka Market, Phuket, a separate branch of the KAI RICHY business: gold melting, gold analysis and processing, X-Ray purity testing. Call 082-974-4242.",
    ogImage: { src: "/images/branches/4329AD16.jpg", width: 1477, height: 1108, alt: "Inside RICHY GOLD at Naka Market, Phuket" },
    keywords: { primary: "gold melting shop Phuket", secondary: ["RICHY GOLD Naka Market", "gold melting Phuket", "gold purity testing Phuket"] },
  } satisfies PageSeo,
  schemaDescription:
    "RICHY GOLD is a gold melting and gold buying shop in Phuket, a branch of KAI RICHY at Naka Market. We melt gold, buy old and damaged gold, and test gold purity with X-Ray. Call 082-974-4242.",
  crumbs: { home: "Home", page: "RICHY GOLD Gold Melting, Phuket" },
  h1: "RICHY GOLD: Gold Melting at Naka Market, Phuket",
  lead:
    "RICHY GOLD is a KAI RICHY branch at Naka Market in Phuket. We look after everything from gold melting and gold buying to processing and purity testing, with fair prices and transparency at every step.",
  sellLead: "Looking to sell gold, diamonds or a watch? See",
  sellLink: "Sell Gold, Diamonds and Luxury Watches in Phuket",
  ctaLine: "Get a Gold Estimate",
  ctaContact: "Contact Us",
  servicesH2: "RICHY GOLD Services",
  services: [
    { icon: "bar", title: "Buying Gold of All Kinds",
      body: "Genuine, old, antique and damaged gold, bought at fair prices, with the basis of every price clearly explained at each step.",
      href: "/we-buy", link: "Details on buying gold, diamonds and luxury watches in Phuket" },
    { icon: "ring", title: "Buying Gold Jewellery",
      body: "Gold jewellery of every style and from any source, valued accurately by weight and purity, at transparent prices." },
    { icon: "flame", title: "Gold Melting",
      body: "Clear, verifiable gold melting, offered only at our RICHY GOLD branch at Naka Market." },
    { icon: "refine", title: "Gold Analysis and Processing",
      body: "Accurate analysis of gold quality, and processing to suit your needs, transparent at every step." },
    { icon: "scan", title: "Gold Purity Testing",
      body: "Accurate gold purity testing with a non-destructive X-Ray machine, for complete peace of mind, at both branches." },
    { icon: "diamond", title: "Buying, Selling and Exchanging Diamonds and Gold",
      body: "We buy, sell and exchange genuine diamonds and gold at both branches." },
    { icon: "shield", title: "Consignment",
      body: "We sell gold, diamonds and luxury watches on consignment at both branches.",
      href: "/services/consignment", link: "Consignment service details" },
    { icon: "ticket", title: "Pawn Ticket Purchase and Redemption",
      body: "We consider buying pawn tickets and can handle the redemption of valuables at both branches." },
  ],
  whyH2: "Why Choose RICHY GOLD",
  reasons: [
    "Fair prices, transparent at every step",
    "Accurate testing with non-destructive X-Ray",
    "Reference prices from the Gold Traders Association of Thailand, which you can verify",
    "On-site valuation at the branch, with the result clearly explained",
    "Two branches in Phuket, with service on LINE and by phone",
  ],
  galleryH2: "Photos from the Branch",
  branchH2: "RICHY GOLD Melting Branch",
  branchLead: "The branch for gold melting, at Naka Market",
};

/**
 * /en/pawn-ticket. Approved by the owner 2026-12-18 (review PT-01 to PT-69, decisions D3 and D5).
 * Translates src/data/pawn-ticket.ts: same facts and conditions, nothing added. Both branches.
 * D3: documents list "national ID card or passport".
 */
export const pawnTicketEn = {
  seo: {
    title: "Pawn Ticket Purchase and Redemption in Phuket | KAI RICHY",
    description:
      "We consider buying pawn tickets and can redeem gold, diamonds, jewelry and valuables at both Phuket branches: KAI RICHY (Floresta) and RICHY GOLD (Naka Market).",
    ogImage: { src: "/images/branches/D7C57040.jpg", width: 1477, height: 1108, alt: "Counter inside RICHY GOLD, Naka Market" },
    keywords: { primary: "pawn ticket redemption Phuket", secondary: ["buy pawn tickets Phuket", "pawn ticket Phuket", "redeem pawned gold Phuket"] },
  } satisfies PageSeo,
  title: "Pawn Ticket Purchase and Redemption",
  lead: "We consider buying pawn tickets and can handle the redemption of valuables, at both branches in Phuket.",
  ctaLine: "Enquire on LINE",
  callPrefix: "Call",
  overview: {
    title: "Service Overview",
    intro:
      "We consider buying pawn tickets and can handle the redemption of gold, diamonds, jewellery, luxury watches and other valuables from government pawnshops, private pawnshops and financial institutions, assessing each case by its details, documents, rights and the conditions of each pawnshop or institution.",
    highlights: [
      "We consider buying pawn tickets",
      "We can handle redemption on your behalf",
      "We check the documents and the status of the ticket",
      "We value each item case by case",
      "We explain the details and costs before you agree",
    ],
  },
  purchase: {
    title: "Considering the Purchase of Pawn Tickets",
    note: "Both options are assessed case by case and must follow the requirements of each pawnbroker or institution.",
    options: [
      { title: "Option 1 · You bring the pawn ticket for us to consider",
        body: "We check the ticket, the rights attached to it, the amount to be paid to redeem it and the related conditions before agreeing to buy." },
      { title: "Option 2 · We assess the redemption amount and the value of the item before agreeing",
        body: "We compare the redemption amount with the value of the pawned item before agreeing how the purchase will be made. Any transfer of rights and the redemption itself must follow the procedure required by law." },
    ],
  },
  redemption: {
    title: "Redemption on Your Behalf",
    body: "We can handle the redemption on your behalf, subject to the following conditions.",
    conditions: [
      "You give us a power of attorney to act for you",
      "Your ownership and legal rights have been verified",
      "It follows the requirements of each pawnbroker or institution",
      "It complies with the relevant laws and regulations",
      "Costs and conditions are agreed before we proceed",
    ],
    noteTitle: "Please Note",
    note:
      "Some pawnbrokers, banks and financial institutions may not allow another person to redeem on your behalf. We check each institution's procedure before taking the matter on.",
  },
  assets: {
    title: "Items, Institutions and Documents",
    note: "Every item must be inspected and valued case by case. We cannot guarantee that every item will be accepted.",
    typesTitle: "Types of Item",
    types: ["Gold and gold jewellery", "Diamonds and jewellery", "Luxury watches", "Other valuables"],
    institutionsTitle: "Tickets and Documents From",
    institutions: [
      "Government pawnshops: state-run pawnshops",
      "Private pawnshops: we check each shop's tickets and conditions",
      "Banks and financial institutions: some bank collateral documents or loan contracts are not pawn tickets and follow different legal procedures. We check the institution's actual procedure before taking the matter on.",
    ],
    documentsTitle: "Documents to Prepare",
    documents: [
      "The original pawn ticket, or related documents",
      "Your national ID card or passport",
      "Evidence of your rights to the ticket or the item",
      "A power of attorney, if needed",
    ],
    maturityTitle: "Matured and Overdue Tickets",
    maturity:
      "We can check tickets that have not yet matured, tickets that have matured and tickets that are overdue, depending on the status of the item and each institution's conditions. We cannot guarantee that every ticket can be redeemed or traded. For an overdue ticket, the status of the item must always be checked with the pawnbroker first.",
  },
  stepsH2: "How the Service Works",
  steps: [
    { title: "Contact the Branch That Suits You", body: "Ask on LINE or call either branch, then bring the pawn ticket and documents to the shop." },
    { title: "Check the Documents and Ticket Status", body: "We check the ticket, the rights attached to it and the status of the item against each institution's conditions." },
    { title: "Assessment Case by Case", body: "We assess the redemption amount and the value of the item." },
    { title: "Details Before You Agree", body: "We tell you the details and costs before you agree to use the service." },
    { title: "Proceeding as Agreed", body: "We buy the ticket or handle the redemption following the procedure of the pawnbroker or institution." },
  ],
  branchH2: "Available at Both Branches",
  locationsLink: "Addresses, opening hours and maps for both branches",
  termsLabel: "Terms of service:",
  disclaimer:
    "The service depends on checking the documents, the rights attached to the ticket, the status of the item and the requirements of each pawnbroker or financial institution, as well as the relevant laws.",
};

/**
 * /en/categories (owner-approved 2026-12-18, review rows CT-01 to CT-18, decisions D1 to D6).
 * Category names come from src/data/categories.ts through ukSpelling (the same labels as the /en/products filter chips).
 */
export const categoriesEn = {
  seo: {
    title: "Product Categories | KAI RICHY",
    description:
      "Product categories at KAI RICHY: diamond jewellery, gold, silver, Nak jewellery, luxury watches and amulet frames.",
    ogImage: { src: "/images/brand/og-default.jpg", width: 1200, height: 630, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" },
    keywords: { primary: "jewellery categories Phuket", secondary: ["diamond jewellery Phuket", "gold jewellery Phuket", "luxury watches Phuket"] },
  } satisfies PageSeo,
  breadcrumb: "Categories",
  eyebrow: "Categories",
  h1: "Categories",
  items: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
  comingSoon: "Coming soon",
  /** Alt text of a category's cover photo when the product has no owner-confirmed English name. */
  coverAlt: (categoryName: string) => `${categoryName}, product photograph from KAI RICHY`,
  /** Alt text when the product has an owner-confirmed English name (same wording as the /en/products cards). */
  coverAltNamed: (name: string) => `${name}, actual product photograph from KAI RICHY`,
};
