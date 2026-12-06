import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { contact } from "@/data/contact";
import { branches } from "@/data/branches";

/** Serialize structured data for a <script type="application/ld+json">. "<" is escaped so no text can close the tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

/** The business as a whole (home page). Verified facts only: no ratings, reviews or prices. Branches are on /locations. */
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  alternateName: "ไก่ ริชชี่",
  url: siteUrl,
  logo: `${siteUrl}${brand.logoArtwork.src}`,
  slogan: brand.tagline,
  // Official profiles: Facebook Page, LINE and the Google Business Profile (Maps) of each branch. Each lists www.kairichy.com back.
  sameAs: [contact.facebook.split("?")[0], contact.line.url, ...branches.map((b) => b.mapsUrl)],
});

/** Breadcrumb trail: name and absolute URL per step, in order. */
export const breadcrumbLd = (steps: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: `${siteUrl}${s.path}` })),
});
