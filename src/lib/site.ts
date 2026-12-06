// Production domain: www.kairichy.com is primary on Vercel (kairichy.com 308-redirects to it). NEXT_PUBLIC_SITE_URL may override it (e.g. for a staging host); used for canonical, sitemap, robots, OG.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.kairichy.com").replace(/\/$/, "");
export const siteName = "KAI RICHY";

// Google Search Console HTML-tag verification for the https://www.kairichy.com property (public value, shown in every page's HTML).
// Keep it: removing it un-verifies the property. NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION may override it.
export const googleSiteVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "70igZcGepN9t6kj_O7bTXJvbMtrX5qUp7GfVk8-4DeU";
