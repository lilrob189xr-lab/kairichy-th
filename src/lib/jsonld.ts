import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { contact } from "@/data/contact";
import { branches } from "@/data/branches";
import { ownerVideo } from "@/data/owner-video";
import { defaultShareImage, type ShareImage } from "@/lib/seo";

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
  publisher: { "@type": "Organization", name: siteName, url: siteUrl },
});

/**
 * The page itself, with its main image (schema.org primaryImageOfPage), so search engines know which image represents it.
 * `path` is site-relative ("/", "/en"); the image defaults to the same 1200x630 share image used for og:image.
 */
export const webPageLd = ({ path, name, lang, image = defaultShareImage }: { path: string; name: string; lang: "th" | "en"; image?: ShareImage }) => {
  const url = `${siteUrl}${path === "/" ? "" : path}`;
  const imageUrl = `${siteUrl}${image.url}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", name: siteName, url: siteUrl },
    primaryImageOfPage: { "@type": "ImageObject", url: imageUrl, contentUrl: imageUrl, width: image.width, height: image.height, caption: image.alt },
  };
};
