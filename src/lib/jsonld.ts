import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { contact, WHATSAPP_URL } from "@/data/contact";
import { branches, branchGeo, type Branch } from "@/data/branches";
import { ownerVideo } from "@/data/owner-video";
import { locationsEn } from "@/data/en-pages";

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
  // WhatsApp Business chat link added (owner-confirmed 2026-12-20).
  sameAs: [contact.facebook.split("?")[0], contact.line.url, WHATSAPP_URL, ...branches.map((b) => b.gbpUrl)],
});

/** Breadcrumb trail: name and absolute URL per step, in order. */
export const breadcrumbLd = (steps: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: `${siteUrl}${s.path}` })),
});

/** Minimal product fields the structured data reads: exactly what the product page shows. */
export type ProductLdInput = {
  slug: string;
  title: string;
  description: string | null;
  /** Public photo paths in the order the gallery shows them. Empty when the owner has not confirmed the photo pairing. */
  imagePaths: string[];
  /** Owner-confirmed attributes shown in the specs list. */
  attributes: { label: string; value: string }[];
  /** Price in THB, only when the page shows it (owner-confirmed). */
  price: number | null;
  /** Page path; defaults to the Thai page /products/<slug>. English product pages pass /en/products/<slug>. */
  path?: string;
};

const BRAND_LABEL = /^(แบรนด์.*|ยี่ห้อ|brand)$/i;

/**
 * Owner-confirmed brand and item condition for specific products that have no brand spec (owner-confirmed 2026-12-20).
 * Keyed by slug; no other product gets itemCondition from here, and availability is never written.
 */
const CONFIRMED_PRODUCT_META: Record<string, { brand: string; itemCondition: "https://schema.org/UsedCondition" }> = {
  "chanel-j12-white-diamond": { brand: "Chanel", itemCondition: "https://schema.org/UsedCondition" },
  "tiffany-t-wire-bracelet": { brand: "Tiffany & Co.", itemCondition: "https://schema.org/UsedCondition" },
};

/**
 * Product structured data for one published product page. Every value is what the page shows:
 * name = H1, description = the visible description, images = the gallery photos, price = the visible price.
 * Left out unless confirmed: brand (only a confirmed spec whose label starts with "แบรนด์", or "ยี่ห้อ"/"Brand"; when the
 * value is "Brand — model", only the brand before "—" is used), offers (only a confirmed price).
 * offers.seller points at the Organization @id of KAI RICHY (P1, owner-approved 2026-12-20).
 * Never written: availability, SKU, GTIN, ratings, reviews.
 * Returns null when there is no confirmed visible price: Google requires offers, review or aggregateRating for a
 * Product, and we never invent ratings, so a product without a price gets no Product structured data (Search Console, 2026-12-19).
 */
export const productLd = (p: ProductLdInput) => {
  if (p.price === null) return null;
  const url = `${siteUrl}${p.path ?? `/products/${p.slug}`}`;
  const brandSpec = p.attributes.find((a) => BRAND_LABEL.test(a.label.trim()) && a.value.trim());
  // "Cartier — Love Ring" -> "Cartier"; a value without "—" (e.g. "Jubilee Diamond", "Lukfook") is used as is.
  const brandName = brandSpec ? brandSpec.value.split("—")[0].trim() : "";
  const confirmed = CONFIRMED_PRODUCT_META[p.slug];
  const brand = brandName ? { value: brandName } : confirmed ? { value: confirmed.brand } : undefined;
  const images = p.imagePaths.map((src) => (src.startsWith("/") ? `${siteUrl}${src}` : src));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.title,
    url,
    ...(p.description ? { description: p.description } : {}),
    ...(images.length > 0 ? { image: images } : {}),
    ...(brand ? { brand: { "@type": "Brand", name: brand.value.trim() } } : {}),
    offers: {
      "@type": "Offer", url, price: p.price, priceCurrency: "THB", seller: { "@id": ORG_ID },
      ...(confirmed ? { itemCondition: confirmed.itemCondition } : {}),
    },
  };
};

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

/** Area the business serves: the branches are in Phuket (Mueang Phuket) and every service page names Phuket. */
export const AREA_SERVED = { "@type": "City", name: "Phuket" } as const;

type LdLang = "th" | "en";

/** One name per branch per page language, shared by every page that describes the branch (same @id), so the name never
 *  differs between pages. Thai pages use the Google Business Profile name (Floresta gbpName, Naka nameTh) so Google matches the
 *  Maps listing; English pages use the English branch name and keep the Thai Maps name and the brand as alternateName. */
export const branchNames = (b: Branch, lang: LdLang) => {
  const gbp = b.gbpName ?? b.nameTh;
  if (lang === "en") {
    const name = locationsEn.jsonLdNames[b.id];
    return { name, alternateName: [...new Set([b.brandName, gbp, b.nameTh].filter((n) => n !== name))] };
  }
  return { name: gbp, alternateName: [...new Set([b.brandName, b.nameTh, ...(b.nameEn ? [b.nameEn] : [])].filter((n) => n !== gbp))] };
};

/** One branch as a JewelryStore on its own page. Verified branch facts only (no ratings, reviews or prices);
 *  postcode, coordinates and hours are derived from the same branch data the visible page uses. */
export const branchLd = (b: Branch, path: string, description: string, lang: LdLang = "th") => {
  const geo = branchGeo(b);
  const postalCode = b.address.match(/\d{5}/g)?.pop();
  return {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    // Same @id as the branch on /locations (and /en/locations), so every page describes one Naka/Floresta entity.
    "@id": `${siteUrl}/locations#${b.id}`,
    ...branchNames(b, lang),
    description,
    // Same url as the branch on /locations (same @id): the page its Google Business Profile links to. The page that shows this schema is its mainEntityOfPage.
    url: `${siteUrl}${b.gbpWebsitePath}`,
    mainEntityOfPage: `${siteUrl}${path}`,
    telephone: b.phoneHref.replace("tel:", ""),
    hasMap: b.gbpUrl,
    // The branch's own Google Business Profile: tells Google this JewelryStore and that Maps listing are one entity.
    sameAs: [b.gbpUrl],
    parentOrganization: { "@id": ORG_ID },
    areaServed: AREA_SERVED,
    address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: "เมืองภูเก็ต", addressRegion: "ภูเก็ต", ...(postalCode ? { postalCode } : {}), addressCountry: "TH" },
    ...(geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng } } : {}),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: EVERY_DAY, opens: hhmm(b.openMin), closes: hhmm(b.closeMin) }],
  };
};

export type ServiceKey = "xray" | "goldMelting" | "consignment" | "pawnTicket" | "buying";

/** A service as offered by the branches that really provide it (flags in data/branches.ts; Naka alone melts gold).
 *  Name is the page's own heading; no prices, ratings or claims. Providers point at the branch @ids used on /locations. */
export const serviceLd = (key: ServiceKey, name: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${siteUrl}${path}#service`,
  name,
  serviceType: name,
  url: `${siteUrl}${path}`,
  areaServed: AREA_SERVED,
  provider: branches.filter((b) => key === "buying" || b.services[key]).map((b) => ({ "@id": `${siteUrl}/locations#${b.id}` })),
});
