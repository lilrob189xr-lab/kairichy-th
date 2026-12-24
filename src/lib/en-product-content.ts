/**
 * Owner-approved English on-page Product Description, Product Specifications, and internal related links
 * for the 26 English product pages (QA-approved 2026-12-24, revised-drafts.md).
 *
 * Kept separate from src/lib/product-seo.ts so Meta Description, OG Description, and Twitter Description
 * remain untouched while the on-page description, Product schema description, and spec table use this data.
 * Products without an entry here (e.g. the 3 indexed English product pages) fall back to en.seo.description.
 */
export interface EnglishProductContent {
  /** On-page Product Description (also used in Product JSON-LD schema). Falls back to en.seo.description when omitted. */
  description?: string;
  /** English specification rows shown before Authenticity and After-sales service. */
  specs?: { label: string; value: string }[];
  /** Optional single related English product slug (owner-approved pairs only, max 1 link per page). */
  relatedSlug?: string;
  /** Link text shown on this page's related link when it must differ from the destination's English name (owner request 2026-12-24). */
  relatedLabel?: string;
}

export const enProductContent: Record<string, EnglishProductContent> = {
  "gold-butterfly-necklace-and-earrings-set": {
    "description": "This set pairs a gold butterfly necklace with a pair of drop earrings, set with gemstones and golden pearls. The earrings show a pair of openwork butterflies, one small and one large, with a row of 5-petal flowers hanging below.",
    "specs": [
      {
        "label": "Material",
        "value": "Gold / gemstones / golden pearls"
      },
      {
        "label": "Set contents",
        "value": "1 gold necklace and 1 pair of earrings"
      },
      {
        "label": "Earring motif",
        "value": "A pair of butterflies (one small, one large) with openwork wings, and 5-petal flowers arranged as a drop"
      }
    ]
  },
  "gold-butterfly-necklace-03-earrings-set": {
    "description": "This necklace and drop-earring set is made in 96.5% gold, with openwork butterfly motifs separated by 5-petal flowers. A satin-matte finish contrasts with the polished edges, and the drop earrings feature a pair of openwork butterflies with graduated 5-petal flowers.",
    "specs": [
      {
        "label": "Material",
        "value": "96.5% gold"
      },
      {
        "label": "Drop earrings",
        "value": "A pair of openwork butterflies with graduated 5-petal flowers"
      },
      {
        "label": "Finish",
        "value": "Satin-matte surface contrasting with polished edges"
      }
    ]
  },
  "selected-gold-diamond-jewelry-set-4-pcs": {
    "description": "A curated selection of four gold and diamond pieces: a chain bracelet, a square diamond ring, and two diamond-set gold bangles in different designs.",
    "specs": [
      {
        "label": "Material",
        "value": "Gold / diamonds"
      },
      {
        "label": "Set contents",
        "value": "4 pieces: chain bracelet, square diamond ring, 2 diamond-set gold bangles"
      }
    ]
  },
  "luxury-gold-gemstone-pearl-jewelry-sets-3-boxes": {
    "description": "Three gold jewellery sets, each in its own box and each with its own motif: openwork butterflies set with gemstones, flowers set with red gemstones, and leaves with pearls.",
    "specs": [
      {
        "label": "Material",
        "value": "Gold / red gemstones / pearls / diamonds"
      },
      {
        "label": "Box 1 (butterfly motif)",
        "value": "Necklace, bracelet, ring and a decorative piece, openwork butterfly design set with gemstones"
      },
      {
        "label": "Box 2 (floral motif)",
        "value": "Necklace, bracelet, ring and earrings, floral design set with red gemstones"
      },
      {
        "label": "Box 3 (leaf motif)",
        "value": "Pearl-drop necklace, necklace with flower pendant, pearl earrings and ring, leaf design"
      },
      {
        "label": "Presentation",
        "value": "3 sets, each with its box"
      }
    ]
  },
  "gold-amulet-frames": {
    "description": "A selection of gold amulet frames in several shapes, together with three rings set with gemstones. You can view the pieces in person at our Phuket branch or ask us on LINE."
  },
  "gold-diamond-collection-lot": {
    "description": "A lot combining gold bars, melted gold and gold jewellery: necklaces, a diamond-set bracelet, a gemstone ring and pendants in a range of designs.",
    "specs": [
      {
        "label": "Material",
        "value": "Gold (several purities) / diamonds / coloured gemstones (ruby, emerald)"
      },
      {
        "label": "Contents",
        "value": "Gold bars, melted gold, necklaces, diamond-set bracelet, gemstone ring, pendants"
      }
    ]
  },
  "cartier-love-white-gold02": {
    "description": "This Cartier Love ring is made in 18K white gold (Au750), in size 58. The band is flat and polished, engraved with the Love collection's screw motif around the circumference.",
    "specs": [
      {
        "label": "Material",
        "value": "18K white gold (Au750)"
      },
      {
        "label": "Size",
        "value": "58"
      },
      {
        "label": "Brand / model",
        "value": "Cartier — Love ring"
      },
      {
        "label": "Design",
        "value": "Flat, polished band engraved with the screw motif around the circumference"
      },
      {
        "label": "Colour",
        "value": "18K white gold"
      }
    ]
  },
  "thai-openwork-nak-belt": {
    "description": "An antique Thai Nak belt worked in fine openwork Thai patterns, with a raised round buckle carrying an openwork flower. Paired connecting links run along the length of the belt. It suits traditional Thai dress, Phuket Baba-Nyonya attire or a collection.",
    "specs": [
      {
        "label": "Buckle",
        "value": "Raised round buckle with an openwork four-petal flower"
      },
      {
        "label": "Occasions",
        "value": "Traditional Thai dress, Phuket local dress (Baba-Nyonya), auspicious ceremonies, or collecting"
      },
      {
        "label": "Material",
        "value": "Nak (rose-gold alloy)"
      }
    ]
  },
  "jubilee-heart-diamond-ring": {
    "description": "This Jubilee Diamond ring centres on a heart-shaped diamond, set in white gold. Its heart and tiara-crown design pairs the centre stone with pear-shaped side stones and a double row of diamonds along the band. It comes with a Jubilee box and a GIA certificate.",
    "specs": [
      {
        "label": "Material",
        "value": "White gold / diamonds"
      },
      {
        "label": "Brand",
        "value": "Jubilee Diamond"
      },
      {
        "label": "Design",
        "value": "Heart and tiara-crown style"
      },
      {
        "label": "Diamond setting",
        "value": "Heart-shaped centre stone surrounded by diamonds, flanked by pear-shaped diamonds, with round diamonds in a double row on the band"
      },
      {
        "label": "Colour",
        "value": "White gold"
      },
      {
        "label": "Included",
        "value": "Jubilee box and GIA certificate"
      }
    ],
    "relatedSlug": "gold-solitaire-pave-ring",
    "relatedLabel": "Jubilee Solitaire Diamond Ring with Pavé Shoulders"
  },
  "piaget-multi-row-diamond-ring": {
    "description": "A wide Piaget diamond band in 18K gold, with several rows of round diamonds pavé-set across the top of the ring. The inside of the wide band is polished, for comfortable wear.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Brand / design",
        "value": "Piaget — multi-row diamond band"
      },
      {
        "label": "Diamond setting",
        "value": "Round diamonds set in several rows across the top of the ring (pavé-set)"
      },
      {
        "label": "Band",
        "value": "Wide band, polished inside, comfortable on the finger"
      }
    ]
  },
  "flush-set-diamond-gold-ring": {
    "description": "A rounded 18K gold band with a polished finish, flush-set with diamonds so the stones sit level with the metal. The smooth surface is comfortable and does not catch on clothing, which suits daily wear or use as a wedding band.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Gold weight",
        "value": "6.6 g"
      },
      {
        "label": "Diamond weight",
        "value": "15 tang (total weight)"
      },
      {
        "label": "Size",
        "value": "60"
      },
      {
        "label": "Band shape",
        "value": "Rounded court / comfort-fit profile, polished"
      },
      {
        "label": "Diamond setting",
        "value": "Flush-set (gypsy-set), level with the band; comfortable, does not catch on clothing"
      }
    ]
  },
  "solitaire-diamond-gold-ring": {
    "description": "A wide 18K gold band set with a single diamond in a square frame. The plain, substantial design suits both men and women for daily wear.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Gold weight",
        "value": "6.5 g"
      },
      {
        "label": "Diamond weight",
        "value": "40 tang"
      },
      {
        "label": "Size",
        "value": "60"
      },
      {
        "label": "Design",
        "value": "Wide band with a single diamond in a square frame"
      }
    ]
  },
  "lukfook-snake-head-diamond-necklace": {
    "description": "A Lukfook necklace in 18K gold with a snake-head pendant pavé-set with diamonds across its face. Two faceted green gemstones form the eyes, and diamond-set links sit symmetrically on either side of the gold chain.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Brand / collection",
        "value": "Lukfook"
      },
      {
        "label": "Pendant design",
        "value": "Snake head (serpent head), pavé-set with diamonds across the pendant and the bail"
      },
      {
        "label": "Pendant eyes",
        "value": "2 faceted green gemstones"
      },
      {
        "label": "Chain",
        "value": "18K gold chain with 2 diamond-set links placed symmetrically, one on each side"
      }
    ]
  },
  "panthere-de-cartier-earrings": {
    "description": "These Cartier earrings are from the Panthère de Cartier collection and are made in 18K gold. They feature the panther form, one of Cartier's signature motifs.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Brand / collection",
        "value": "Cartier — Panthère de Cartier"
      },
      {
        "label": "Signature design",
        "value": "Panther form"
      }
    ]
  },
  "vintage-silver-cutlery-set": {
    "description": "An antique silver cutlery set with handles carved in low relief with European flowers and vines in the Baroque or Rococo style. The silver has a polished finish, and the set comes in a green velvet-lined box. It suits special occasions or collecting.",
    "specs": [
      {
        "label": "Material",
        "value": "Silver"
      },
      {
        "label": "Design",
        "value": "Handles carved in low relief with flowers and vines in an antique European style (Baroque / Rococo)"
      },
      {
        "label": "Finish",
        "value": "Polished silver"
      },
      {
        "label": "Included",
        "value": "Green velvet-lined box"
      }
    ]
  },
  "diamond-jewelry-collection-set": {
    "description": "A curated collection of diamond jewellery: a floral diamond bracelet, square diamond earrings, two diamond pendants and four diamond rings, set in gold and white gold.",
    "specs": [
      {
        "label": "Material",
        "value": "Diamonds"
      },
      {
        "label": "Contents",
        "value": "Floral diamond bracelet, square diamond earrings, 2 diamond pendants, 4 diamond rings, set in gold and white gold"
      }
    ]
  },
  "gold-solitaire-pave-ring": {
    "description": "A Jubilee solitaire ring with a single diamond held by four prongs on a gold band. The setting is white, and the shoulders carry a row of diamonds. It suits an engagement or a special occasion.",
    "specs": [
      {
        "label": "Material",
        "value": "Gold / diamonds"
      },
      {
        "label": "Design",
        "value": "Single diamond held by 4 prongs, white setting, shoulders set with a row of diamonds"
      }
    ],
    "relatedSlug": "jubilee-heart-diamond-ring"
  },
  "oval-halo-diamond-ring": {
    "description": "An oval diamond surrounded by a halo of diamonds, set in white gold. The band is set with a row of diamonds.",
    "specs": [
      {
        "label": "Material",
        "value": "White gold / diamonds"
      },
      {
        "label": "Size",
        "value": "56"
      },
      {
        "label": "Design",
        "value": "Oval halo with a diamond-set band"
      }
    ]
  },
  "bvlgari-diamond-drop-earrings": {
    "description": "These BVLGARI BVLGARI drop earrings are made in two-tone 18K gold and white gold. Layered circular discs are engraved with the BVLGARI · BVLGARI logo. Diamonds encircle both the upper and lower discs.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold / 18K white gold (two-tone gold) / diamonds"
      },
      {
        "label": "Brand / model",
        "value": "BVLGARI — BVLGARI BVLGARI circle drop earrings"
      },
      {
        "label": "Design",
        "value": "Layered two-tone circular drop earrings engraved BVLGARI · BVLGARI, with diamonds encircling both the upper and lower parts"
      }
    ]
  },
  "bvlgari-bzero1-ring": {
    "description": "This BVLGARI B.zero1 ring is the 1-band version, made in 18K gold (750). Both edges of the band are engraved with the BVLGARI · BVLGARI lettering. The listed size is 53.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold (750)"
      },
      {
        "label": "Size",
        "value": "53"
      },
      {
        "label": "Brand / model",
        "value": "BVLGARI — B.zero1 (1-band)"
      },
      {
        "label": "Design",
        "value": "Both edges of the band engraved with BVLGARI · BVLGARI lettering around the circumference"
      }
    ],
    "relatedSlug": "rose-gold-ceramic-rings-pair"
  },
  "jubilee-halo-diamond-necklace": {
    "description": "A Jubilee Diamond necklace in white gold with a pendant holding a round centre diamond. Diamonds are set into the chain on both sides of the pendant.",
    "specs": [
      {
        "label": "Material",
        "value": "White gold / diamonds"
      },
      {
        "label": "Diamond size",
        "value": "4.39–4.40 x 2.63 mm"
      }
    ]
  },
  "van-cleef-alhambra": {
    "description": "This Van Cleef & Arpels Vintage Alhambra set pairs a necklace with earrings in 18K gold. Each piece features the collection's four-leaf clover motif in white mother-of-pearl, outlined with a gold beaded edge. The listed materials are 18K gold (750/1000) and white mother-of-pearl, and the earrings measure 15 mm. The earrings fasten with a post and clip back.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold (750/1000), white mother-of-pearl"
      },
      {
        "label": "Earrings",
        "value": "15 mm (0.59 in)"
      },
      {
        "label": "Necklace",
        "value": "Four-leaf clover pendant in white mother-of-pearl with a gold beaded edge, on a gold chain"
      },
      {
        "label": "Signature design",
        "value": "Four-leaf clover in white mother-of-pearl framed by a gold beaded edge"
      },
      {
        "label": "Earring fastening",
        "value": "Post with clip back"
      }
    ]
  },
  "tiffany-t-wire-bracelet": {
    "description": "The Tiffany & Co. Tiffany T Wire bracelet is crafted in 18K yellow gold. It is an open wire cuff shaped as two T motifs facing one another. Mother-of-pearl and diamonds tip the T ends, and the listed size is 16–17.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold (yellow gold) / diamonds / mother-of-pearl"
      },
      {
        "label": "Size",
        "value": "16–17"
      },
      {
        "label": "Design",
        "value": "Open wire cuff shaped as two T motifs facing one another"
      }
    ]
  },
  "cc-diamond-stud-earrings": {
    "description": "Stud earrings in the interlocking CC logo design, made in white gold and set with diamonds across the front. The classic design suits daily wear, and the earrings come with a certificate of authenticity inspection.",
    "specs": [
      {
        "label": "Material",
        "value": "White gold / diamonds"
      },
      {
        "label": "Diamond weight",
        "value": "45 tang"
      },
      {
        "label": "Design",
        "value": "Interlocking CC logo studs"
      },
      {
        "label": "Included",
        "value": "Certificate of authenticity inspection"
      }
    ]
  },
  "rose-gold-ceramic-rings-pair": {
    "description": "A pair of BVLGARI B.zero1 rings in rose gold: one wider band with a black ceramic core, and one narrower 1-band ring. The edges of the bands are engraved with the BVLGARI logo.",
    "specs": [
      {
        "label": "Material",
        "value": "18K gold"
      },
      {
        "label": "Colour",
        "value": "Rose gold"
      },
      {
        "label": "Brand",
        "value": "BVLGARI"
      },
      {
        "label": "Design",
        "value": "Both edges of the band engraved with BVLGARI · BVLGARI lettering around the circumference"
      },
      {
        "label": "Set contents",
        "value": "2 rings: a wider band with a black ceramic core, and a narrower 1-band ring"
      }
    ],
    "relatedSlug": "bvlgari-bzero1-ring"
  },
  "chanel-j12-white-diamond": {
    "description": "This Chanel J12 is a 38 mm automatic watch designed for women. The dial carries twelve diamond hour markers and a date display. The watch combines white ceramic and stainless steel with diamonds.",
    "specs": [
      {
        "label": "Material",
        "value": "White ceramic (high-resistance white ceramic) / stainless steel / diamonds"
      },
      {
        "label": "Case size",
        "value": "38 mm"
      },
      {
        "label": "Movement",
        "value": "Automatic"
      },
      {
        "label": "Designed for",
        "value": "Women"
      },
      {
        "label": "Dial",
        "value": "12 diamond hour markers, date display"
      }
    ]
  },
};
