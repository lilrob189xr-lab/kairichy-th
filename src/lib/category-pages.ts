import type { PageSeo } from "@/data/en-pages";

/**
 * Categories that have their own page: /categories/<slug> and /en/categories/<slug>.
 * The other categories have one or two pieces each, so they stay a filter on /products until there is enough to show.
 * Each new slug also needs a pair in LOCALE_PAIRS (src/lib/i18n-routes.ts) and a line in src/app/sitemap.xml/route.ts.
 * Copy uses only facts already on the site. No prices, rates, percentages or guarantees.
 */
export type CategoryPageSlug = "gold" | "diamond";

type Guide = { th: string; en: string; href: string };

type CategoryPageCopy = {
  th: { title: string; description: string; h1: string; lead: string };
  en: { seo: PageSeo; h1: string; lead: string };
  /** Related pages that already exist on the site. */
  guides: Guide[];
};

const ogImage = {
  src: "/images/brand/og-default.jpg", width: 1200, height: 630,
  alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value",
};

export const categoryPages: Record<CategoryPageSlug, CategoryPageCopy> = {
  gold: {
    th: {
      title: "เครื่องประดับทอง ภูเก็ต แหวน สร้อยคอ ต่างหูทองคำ",
      description:
        "ชมเครื่องประดับทองคำที่ KAI RICHY ภูเก็ต ทั้งแหวน สร้อยคอ ต่างหู และเครื่องประดับแบรนด์หรู คัดสรรและตรวจสอบโดยร้าน สอบถามทาง LINE หรือโทรถึงสาขา",
      h1: "เครื่องประดับทองใน\u2060ภูเก็ต",
      lead: "แหวน สร้อยคอ ต่างหู และเครื่องประดับทองคำ คัดสรรและตรวจสอบโดย KAI RICHY สินค้าส่วนใหญ่เป็นสินค้ามือสอง สอบถามสภาพของแต่ละชิ้นได้ทาง LINE",
    },
    // DRAFT (English copy): waiting for owner approval.
    en: {
      seo: {
        title: "Gold Jewellery in Phuket: Rings, Necklaces | KAI RICHY",
        description:
          "Browse gold jewellery at KAI RICHY Phuket: rings, necklaces, earrings and designer pieces, selected and checked by the shop. Enquire on LINE or call a branch.",
        ogImage,
        keywords: { primary: "gold jewellery Phuket", secondary: ["gold rings Phuket", "gold necklace Phuket"] },
      },
      h1: "Gold Jewellery in Phuket",
      lead: "Gold rings, necklaces, earrings and other pieces, selected and checked by KAI RICHY. Most items are pre-owned: ask us on LINE about the condition of any piece.",
    },
    guides: [
      { th: "รับซื้อทอง เพชร นาฬิกา", en: "Sell your gold, diamonds or watches", href: "/we-buy" },
      { th: "วิธีเช็กทองแท้", en: "How to check real gold", href: "/articles/how-to-check-real-gold" },
      { th: "บริการหลอมทอง", en: "Gold melting service", href: "/services/gold-melting" },
    ],
  },
  diamond: {
    th: {
      title: "เครื่องประดับเพชร ภูเก็ต แหวนเพชร ต่างหู สร้อยคอ",
      description:
        "ชมแหวนเพชร ต่างหูเพชร สร้อยคอ และกำไลเพชรที่ KAI RICHY ภูเก็ต คัดสรรและตรวจสอบโดยร้าน สอบถามรายละเอียดทาง LINE หรือโทรถึงสาขา",
      h1: "เครื่องประดับเพชรใน\u2060ภูเก็ต",
      lead: "แหวนเพชร ต่างหู สร้อยคอ และกำไล คัดสรรและตรวจสอบโดย KAI RICHY สินค้าส่วนใหญ่เป็นสินค้ามือสอง สอบถามสภาพของแต่ละชิ้นได้ทาง LINE",
    },
    // DRAFT (English copy): waiting for owner approval.
    en: {
      seo: {
        title: "Diamond Jewellery in Phuket: Rings, Earrings | KAI RICHY",
        description:
          "Browse diamond rings, earrings, necklaces and bracelets at KAI RICHY Phuket, selected and checked by the shop. Enquire on LINE or call a branch.",
        ogImage,
        keywords: { primary: "diamond jewellery Phuket", secondary: ["diamond rings Phuket", "diamond earrings Phuket"] },
      },
      h1: "Diamond Jewellery in Phuket",
      lead: "Diamond rings, earrings, necklaces and bracelets, selected and checked by KAI RICHY. Most items are pre-owned: ask us on LINE about the condition of any piece.",
    },
    guides: [
      { th: "รับซื้อทอง เพชร นาฬิกา", en: "Sell your gold, diamonds or watches", href: "/we-buy" },
      { th: "เตรียมตัวก่อนขายทองและเพชร", en: "Before you sell gold or diamonds", href: "/articles/sell-gold-diamonds-phuket" },
      { th: "ตรวจสอบด้วยเครื่อง X-Ray", en: "X-Ray metal testing", href: "/services/x-ray" },
    ],
  },
};

export const categoryPageSlugs = Object.keys(categoryPages) as CategoryPageSlug[];

export const isCategoryPageSlug = (slug: string): slug is CategoryPageSlug => Object.hasOwn(categoryPages, slug);

/** Thai path of a category: its own page when it has one, otherwise the filtered collection. */
export const categoryPath = (slug: string) =>
  isCategoryPageSlug(slug) ? `/categories/${slug}` : `/products?category=${slug}`;
