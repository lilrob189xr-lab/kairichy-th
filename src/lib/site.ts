// Production domain: www.kairichy.com is primary on Vercel (kairichy.com 308-redirects to it). NEXT_PUBLIC_SITE_URL may override it (e.g. for a staging host); used for canonical, sitemap, robots, OG.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.kairichy.com").replace(/\/$/, "");
export const siteName = "KAI RICHY";

// Google Search Console HTML-tag verification token (Vercel env). Unset = no meta tag.
export const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined;
