// English guides (/en/articles, /en/articles/<slug>). Translation of src/data/articles.ts, owner-approved 2026-12-18
// (review rows UI-01 to UI-13 and AR1-01 to AR5-xx; decisions D1 to D7). Facts match the Thai guides one to one:
// no prices, rates, promises or services beyond them. Slugs and `published` dates come from the Thai data.
import type { ArticleSection } from "@/data/articles";

export interface ArticleEn {
  slug: string;
  title: string;
  description: string;
  /** Optional <title> / meta description when they differ from the visible H1 and lead (SEO length limits). The H1 stays `title`. */
  metaTitle?: string;
  metaDescription?: string;
  intro: string;
  sections: ArticleSection[];
  /** Same order as the Thai article's `related`; the hrefs come from there. */
  relatedLabels: string[];
}

export const articlesEnIndex = {
  seo: {
    // DRAFT description (SEO fix phase 1): waiting for owner approval.
    title: "Guides to Gold, Diamonds and Watches | KAI RICHY",
    description: "Guides from KAI RICHY Phuket: how to check real gold, selling gold and diamonds, selling pre-owned luxury watches, gold melting and jewellery care.",
  },
  label: "Guides",
  h1: "Guides and Knowledge",
  intro: "Answers to what customers ask us most about gold, diamonds, watches and jewellery care.",
  home: "Home",
  crumb: "Guides",
  readMore: "Read more",
  breadcrumbLabel: "Breadcrumb",
  ctaLead: "Ask KAI RICHY on LINE or at our branches in Phuket",
  ctaLine: "Enquire on LINE",
  others: "More guides",
};

export const articlesEn: ArticleEn[] = [
  {
    "slug": "how-to-check-real-gold",
    "metaTitle": "Check Real vs Fake Gold & X-Ray Testing in Phuket",
    "metaDescription": "Check real vs fake gold by hallmarks, weight and warranty cards, what not to try yourself, and non-destructive X-Ray metal testing at KAI RICHY in Phuket.",
    "title": "How to Check Whether Gold Is Real or Fake, and X-Ray Testing in Phuket",
    "description": "A first check of real and fake gold using hallmarks, weight and warranty cards, what not to try yourself, and non-destructive X-Ray precious metal testing at KAI RICHY in Phuket.",
    "intro": "Fake and gold-plated pieces can now look very convincing, and the naked eye can only tell you so much. This guide covers what you can check yourself, what you should not do, and when to have a shop test the piece with proper equipment.",
    "sections": [
      {
        "h": "1. Check the hallmark",
        "p": [
          "Most gold jewellery has a number stamped on the clasp, the inside of a ring or a small tag on a chain to show its purity. The numbers you will see most often are:"
        ],
        "list": [
          "96.5 or 965: Thai standard gold (96.5% gold)",
          "99.99 or 24K: pure gold",
          "750 or 18K: 75% gold",
          "585 or 14K: 58.5% gold",
          "375 or 9K: 37.5% gold"
        ]
      },
      {
        "h": "Is a hallmark enough?",
        "p": [
          "A hallmark tells you what percentage of gold the piece is meant to contain, but fake marks can be stamped too. Treat it as supporting information, not proof that the piece is genuine."
        ]
      },
      {
        "h": "2. Compare weight with size",
        "p": [
          "Gold is much heavier than common metals, so a piece that looks large but feels unusually light should be checked further. Thai gold is sold by the baht: 1 baht of gold jewellery weighs 15.16 grams, and 1 baht of gold bar weighs 15.244 grams.",
          "If the weight on the warranty card does not match what the piece actually weighs, be cautious."
        ]
      },
      {
        "h": "3. Check the paperwork and origin",
        "p": [
          "A warranty card or receipt from the gold shop that states the weight, purity and shop name makes the piece traceable. Always keep it together with the piece."
        ]
      },
      {
        "h": "What not to do yourself",
        "list": [
          "Bite, scrape or file the gold: it damages the piece and lowers its value.",
          "Drip chemical solutions on it to test it: this is dangerous and damages the surface.",
          "Rely on a magnet: gold is not magnetic, but many metals used in fake gold are not magnetic either.",
          "Trust colour or shine alone: plated pieces can look very like real gold."
        ]
      },
      {
        "h": "Non-destructive X-Ray testing",
        "p": [
          "The more reliable way is to have a shop test the piece with equipment. KAI RICHY offers X-Ray precious metal testing that does not damage the piece, so nothing needs to be scraped or cut.",
          "The service is available at both of our branches in Phuket: Central Phuket Floresta (3rd floor) and Naka Market. You can ask for details on LINE or call the branch before you visit."
        ]
      }
    ],
    "relatedLabels": [
      "X-Ray precious metal testing",
      "Our branches in Phuket"
    ]
  },
  {
    "slug": "sell-gold-diamonds-phuket",
    "metaTitle": "Sell Gold & Diamond Jewelry in Phuket: How to Prepare",
    "metaDescription": "Before selling gold, diamonds, diamond rings and jewelry in Phuket: documents to bring, the reference gold price, what affects a diamond value, and how to enquire.",
    "title": "Selling Gold, Diamonds and Diamond Rings in Phuket: What to Prepare",
    "description": "How to prepare before selling gold, diamonds, diamond rings and jewellery in Phuket: the documents to bring, the gold price used as a reference, what affects a diamond's value, and how to enquire with KAI RICHY.",
    "intro": "Before you sell gold or diamonds, having your items and information ready means a quicker and clearer valuation. This guide covers what to know, for both gold and diamond jewellery.",
    "sections": [
      {
        "h": "What to prepare",
        "list": [
          "The item itself, gently cleaned. There is no need to polish or re-plate it.",
          "The warranty card, receipt or diamond certificate, if you have one.",
          "The original box or accessories for branded jewellery, if you have them.",
          "Your national ID card or passport: shops that buy gold generally ask to see the seller's ID, so check which documents you need before you travel."
        ]
      },
      {
        "h": "How is the gold price decided?",
        "p": [
          "Gold prices in Thailand follow the announcements of the Gold Traders Association of Thailand, which can change several times a day with the world market and the baht exchange rate. The buying price for gold jewellery therefore depends on when you sell, the weight and the purity of the gold.",
          "1 baht of gold jewellery weighs 15.16 grams, while 1 baht of gold bar weighs 15.244 grams. Knowing the weight of your piece in advance helps you understand the price you are offered."
        ]
      },
      {
        "h": "What affects a diamond's value?",
        "p": [
          "Every diamond is different in value. The main factors used to assess a diamond are known as the 4Cs."
        ],
        "list": [
          "Carat: the weight of the diamond.",
          "Colour: the more colourless the diamond, the rarer it is.",
          "Clarity: how few or many internal inclusions it has.",
          "Cut: the quality of the cut, which affects its sparkle."
        ]
      },
      {
        "h": "Can I sell a diamond without a certificate?",
        "p": [
          "A diamond certificate makes valuation easier, but you can still sell without one. KAI RICHY buys diamond jewellery with or without a certificate, including loose and old diamonds, regardless of which shop they were bought from."
        ]
      },
      {
        "h": "How it works with KAI RICHY",
        "list": [
          "Contact us on LINE or by phone and tell us what you would like to sell.",
          "Choose the branch that suits you: Central Phuket Floresta (3rd floor) or Naka Market.",
          "Your items are valued in person at the branch."
        ],
        "after": [
          "Besides gold and diamonds, we also buy luxury brand jewellery, gemstones, luxury watches, amulets and amulet cases, and old coins. See the full list on our We Buy page."
        ]
      }
    ],
    "relatedLabels": [
      "WE BUY: we buy gold, diamonds and jewellery",
      "Our branches in Phuket"
    ]
  },
  {
    "slug": "sell-luxury-watch-phuket",
    "metaTitle": "Sell a Pre-Owned Luxury Watch in Phuket (Rolex, AP)",
    "metaDescription": "Selling a pre-owned Rolex, Patek Philippe, Audemars Piguet or TAG Heuer in Phuket: accessories to have, what to avoid, and sending LINE photos for an estimate.",
    "title": "Selling a Pre-Owned Luxury Watch in Phuket (Rolex, Patek Philippe, AP): What to Know",
    "description": "How to prepare to sell a pre-owned Rolex, Patek Philippe, Audemars Piguet or TAG Heuer watch in Phuket: the accessories to have, what not to do before selling, and sending photos on LINE for an initial estimate.",
    "intro": "Pre-owned luxury watches have a clear resale market, but the price depends on many details. Having your information ready helps us give you a more accurate valuation, more quickly.",
    "sections": [
      {
        "h": "Accessories that help the price",
        "list": [
          "The original watch box",
          "The warranty card or the brand's certificate",
          "Removed bracelet links, if you have them",
          "Receipts or service history"
        ],
        "after": [
          "A watch with its full set is usually easier to value, but you can still sell one without. KAI RICHY considers watches both with and without the full set."
        ]
      },
      {
        "h": "What not to do before selling",
        "list": [
          "Polish the case or bracelet yourself: poor polishing spoils the shape and lowers the value.",
          "Replace parts with anything that is not genuine from the brand.",
          "Open the case back yourself."
        ]
      },
      {
        "h": "What to know before you enquire",
        "list": [
          "The brand and model (shown on the dial and the warranty card)",
          "The reference number and the year of purchase, if you know them",
          "The overall condition, and whether the watch still runs normally"
        ]
      },
      {
        "h": "Send photos on LINE for an initial estimate",
        "p": [
          "KAI RICHY buys pre-owned luxury watches from ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET (AP) and TAG HEUER. You can send photos of your watch for an initial estimate straight away, without opening the watch or making an appointment elsewhere.",
          "Photos that help with the estimate: the dial, the side of the case, the case back, the bracelet, the clasp and any accessories you have."
        ]
      }
    ],
    "relatedLabels": [
      "WE BUY: we buy luxury watches",
      "All services"
    ]
  },
  {
    "slug": "gold-melting-guide",
    "metaTitle": "Gold Melting in Phuket: What It Is and What to Melt",
    "title": "What Is Gold Melting, Which Gold Should Be Melted, and Gold Melting in Phuket",
    "description": "What gold melting is, which old, scrap and damaged gold is usually melted, what to know beforehand, and the gold melting service at RICHY GOLD, Naka Market, Phuket.",
    "intro": "Many households keep old gold, a broken chain or a single earring. Melting gold is one way to combine these pieces into one and get a clearer idea of their value.",
    "sections": [
      {
        "h": "What is gold melting?",
        "p": [
          "Gold melting means using high heat to turn gold into liquid, then pouring it into a new shape such as a bar or a lump. During melting, some impurities separate out, which shows the true gold content of the piece."
        ]
      },
      {
        "h": "Which gold is usually melted?",
        "list": [
          "Scrap and damaged gold, such as a broken chain or a snapped ring",
          "Earrings or jewellery with only one of the pair left",
          "Old gold you no longer wear and would like to combine into one piece",
          "Gold of uncertain purity, where you want to know the true gold content"
        ]
      },
      {
        "h": "What to know before melting",
        "list": [
          "The weight after melting may be lower than before if the piece contains impurities, solder or attached gemstones and diamonds.",
          "Remove any diamonds or gemstones first, or ask the shop how they will be handled.",
          "Gold jewellery that is still attractive and wearable may be worth more as jewellery than melted, so ask the shop before you decide."
        ]
      },
      {
        "h": "KAI RICHY's gold melting service",
        "p": [
          "Gold melting is available only at our RICHY GOLD branch at Naka Market, Phuket, open daily 09:00–19:30. This branch also buys gold and offers X-Ray precious metal testing.",
          "You can ask about details, timing and fees on LINE or by calling 082-974-4242 before you visit."
        ]
      }
    ],
    "relatedLabels": [
      "Gold melting service",
      "RICHY GOLD: we buy and melt gold"
    ]
  },
  {
    "slug": "jewelry-care-safety",
    "metaTitle": "Caring for and Storing Gold & Diamond Jewelry",
    "metaDescription": "How to care for gold and diamond jewelry day to day, clean it safely, store it to avoid scratches and loss, and when to have it checked or repaired by a shop.",
    "title": "Caring for and Storing Gold and Diamond Jewellery Safely",
    "description": "How to care for gold and diamond jewellery day to day, clean it safely, store it to avoid scratches and loss, and when to have it checked or repaired by a shop.",
    "intro": "Gold and diamond jewellery can last for decades if it is looked after properly. Simple daily care protects both its beauty and its value, and reduces the risk of a diamond or gemstone coming loose.",
    "sections": [
      {
        "h": "In daily life",
        "list": [
          "Take jewellery off before swimming, especially in chlorinated pools and sea water.",
          "Take it off before exercising, doing housework or using cleaning chemicals.",
          "Put jewellery on after applying cream, perfume or hairspray."
        ]
      },
      {
        "h": "Cleaning it safely",
        "list": [
          "Soak it briefly in warm water with a little mild washing-up liquid.",
          "Gently brush with a soft brush, especially underneath the diamond.",
          "Rinse in clean water and pat dry with a soft cloth.",
          "Avoid abrasive powders, toothpaste, strong chemical solutions or chlorine."
        ]
      },
      {
        "h": "Storing it to avoid scratches and loss",
        "list": [
          "Store each piece separately in a cloth pouch or its own compartment. Diamonds are very hard and can scratch other pieces.",
          "Fasten chains by their clasps so they do not tangle.",
          "Keep warranty cards and certificates together with the piece.",
          "Take photos of important pieces to keep for reference later.",
          "Keep high-value pieces in a safe or another secure place."
        ]
      },
      {
        "h": "When to have it checked",
        "p": [
          "If a diamond or gemstone feels loose, a prong is bent or a clasp is slack, stop wearing the piece and take it to a shop before the stone is lost.",
          "KAI RICHY offers jewellery repair, re-securing and adjusting settings, and the setting of diamonds and gemstones in many styles. Ask us on LINE or at a branch."
        ]
      }
    ],
    "relatedLabels": [
      "Jewellery repair and care services",
      "Our branches in Phuket"
    ]
  }
];

export const getArticleEn = (slug: string) => articlesEn.find((a) => a.slug === slug);
