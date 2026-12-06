import { contact } from "@/data/contact";

/**
 * The official KAI RICHY presences. Every channel listed here must point back to
 * https://www.kairichy.com so search engines can confirm they belong to the same business.
 * Owner checklist: docs/OFFICIAL-PRESENCE.md
 */
export const official = {
  facebook: contact.facebook.split("?")[0], // canonical Page URL without locale query
  line: contact.line.url,
  /** Google Business Profile links per branch (the Maps share links from branches.ts are used as hasMap). */
} as const;

/** Verification tokens from Google Search Console and Meta Business Suite, set in Vercel env vars. */
export const verification = {
  google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION || undefined,
} as const;
