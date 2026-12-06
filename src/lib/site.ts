// Official production domain: https://www.kairichy.com (the address listed on the Facebook Page and Google Business Profiles).
// NEXT_PUBLIC_SITE_URL may override it (e.g. for a staging host); used for canonical, sitemap, robots, OG and structured data.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.kairichy.com").replace(/\/$/, "");
export const siteName = "KAI RICHY";
