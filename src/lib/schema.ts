import { branches, type Branch } from "@/data/branches";
import { contact } from "@/data/contact";
import { siteUrl, siteName } from "@/lib/site";

// Structured data uses verified business facts only: no ratings, reviews or prices.
// Name, address and phone come from src/data/branches.ts, the single NAP source that
// Google Business Profile and the Facebook/Instagram pages must match word for word.

const hours: Record<Branch["id"], string> = {
  "kai-richy-floresta": "Mo-Su 10:00-20:00",
  "richy-gold-naka": "Mo-Su 09:00-19:30",
};

export const sameAs = [contact.facebook, contact.instagram].filter(Boolean) as string[];

export const organizationId = `${siteUrl}/#organization`;
export const branchId = (b: Branch) => `${siteUrl}/locations#${b.id}`;

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": organizationId,
  name: siteName,
  url: siteUrl,
  logo: `${siteUrl}/icon.png`,
  sameAs,
  contactPoint: branches.map((b) => ({
    "@type": "ContactPoint",
    telephone: b.phoneHref.replace("tel:", ""),
    contactType: "customer service",
    areaServed: "TH",
    availableLanguage: ["th", "en"],
  })),
  subOrganization: branches.map((b) => ({ "@id": branchId(b) })),
};

export const branchJsonLd = (b: Branch) => ({
  "@context": "https://schema.org",
  "@type": "JewelryStore",
  "@id": branchId(b),
  name: b.nameTh,
  alternateName: [b.brandName, b.nameEn].filter(Boolean),
  url: `${siteUrl}/locations`,
  telephone: b.phoneHref.replace("tel:", ""),
  address: {
    "@type": "PostalAddress",
    streetAddress: b.address,
    addressLocality: "อำเภอเมืองภูเก็ต",
    addressRegion: "ภูเก็ต",
    addressCountry: "TH",
  },
  openingHours: hours[b.id],
  hasMap: b.mapsUrl,
  parentOrganization: { "@id": organizationId },
  sameAs,
});
