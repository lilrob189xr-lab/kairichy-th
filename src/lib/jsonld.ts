import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { contact } from "@/data/contact";
import { branches, branchGeo, type Branch } from "@/data/branches";
import { ownerVideo } from "@/data/owner-video";

/** Stable @id of the business, so every page's structured data points at the same Organization entity. */
const ORG_ID = `${siteUrl}/#organization`;

/** Serialize structured data for a <script type="application/ld+json">. "<" is escaped so no text can close the tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

/** The business as a whole (home page). Verified facts only: no ratings, reviews or prices. Branches are on /locations. */
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORG_ID,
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

/** Owner introduction video on the home page. Owner-approved title, description and dates only. English pages use the English title; description and inLanguage stay as approved. */
export const ownerVideoLd = (lang: "th" | "en" = "th") => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: lang === "en" ? ownerVideo.title.en : ownerVideo.title.th,
  description: ownerVideo.description,
  thumbnailUrl: `${siteUrl}${ownerVideo.poster.src}`,
  uploadDate: ownerVideo.uploadDate,
  duration: ownerVideo.durationIso,
  contentUrl: `${siteUrl}${ownerVideo.src}`,
  inLanguage: "th",
  publisher: { "@type": "Organization", "@id": ORG_ID, name: siteName, url: siteUrl },
});

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const EVERY_DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** One branch as a JewelryStore on its own page. Verified branch facts only (no ratings, reviews or prices);
 *  postcode, coordinates and hours are derived from the same branch data the visible page uses. */
export const branchLd = (b: Branch, path: string, description: string) => {
  const geo = branchGeo(b);
  const postalCode = b.address.match(/\d{5}/g)?.pop();
  return {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    // Same @id as the branch on /locations (and /en/locations), so every page describes one Naka/Floresta entity.
    "@id": `${siteUrl}/locations#${b.id}`,
    name: b.nameTh,
    alternateName: b.nameEn ? [b.brandName, b.nameEn] : b.brandName,
    description,
    url: `${siteUrl}${path}`,
    telephone: b.phoneHref.replace("tel:", ""),
    hasMap: b.mapsUrl,
    parentOrganization: { "@id": ORG_ID },
    address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: "เมืองภูเก็ต", addressRegion: "ภูเก็ต", ...(postalCode ? { postalCode } : {}), addressCountry: "TH" },
    ...(geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng } } : {}),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: EVERY_DAY, opens: hhmm(b.openMin), closes: hhmm(b.closeMin) }],
  };
};
