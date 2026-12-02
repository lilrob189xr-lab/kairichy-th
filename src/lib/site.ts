// Production domain. NEXT_PUBLIC_SITE_URL may override it (e.g. for a staging host); used for canonical, sitemap, robots, OG.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://kairichy.com").replace(/\/$/, "");
export const siteName = "KAI RICHY";
