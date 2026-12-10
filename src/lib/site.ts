// Production domain. NEXT_PUBLIC_SITE_URL may override it (e.g. for a staging host); used for canonical, sitemap, robots, OG.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://kairichy.com").replace(/\/$/, "");
export const siteName = "KAI RICHY";

/** Default share image (1200x630) for og:image / twitter:image and schema.org primaryImageOfPage. */
export const defaultOgImage = {
  url: "/images/og/kai-richy-og.jpg",
  width: 1200,
  height: 630,
  alt: "KAI RICHY Diamond ร้านทองคำ เพชร และเครื่องประดับในภูเก็ต",
  type: "image/jpeg",
} as const;
