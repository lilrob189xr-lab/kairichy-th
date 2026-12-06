import { brand } from "@/data/brand";
import { branches, type Branch } from "@/data/branches";
import { official } from "@/data/official";
import { siteUrl } from "@/lib/site";

// Structured data uses verified business facts only: no ratings, reviews or prices.
export const ORG_ID = `${siteUrl}/#organization`;
export const SITE_ID = `${siteUrl}/#website`;
export const branchId = (b: Branch) => `${siteUrl}/locations#${b.id}`;

const hours: Record<Branch["id"], { opens: string; closes: string }> = {
  "kai-richy-floresta": { opens: "10:00", closes: "20:00" },
  "richy-gold-naka": { opens: "09:00", closes: "19:30" },
};

export function branchJsonLd(b: Branch) {
  const h = hours[b.id];
  return {
    "@type": "JewelryStore",
    "@id": branchId(b),
    name: b.id === "kai-richy-floresta" ? "KAI RICHY สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า" : "ริชชี่โกลด์หลอมทอง สาขาตลาดท้ายรถนาคา (RICHY GOLD)",
    alternateName: b.nameEn,
    url: `${siteUrl}/locations`,
    image: `${siteUrl}${brand.logoArtwork.src}`,
    telephone: b.phoneHref.replace("tel:", ""),
    address: {
      "@type": "PostalAddress",
      streetAddress: b.address,
      addressLocality: "เมืองภูเก็ต",
      addressRegion: "ภูเก็ต",
      ...(b.id === "richy-gold-naka" ? { postalCode: "83120" } : {}),
      addressCountry: "TH",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: h.opens,
      closes: h.closes,
    },
    hasMap: b.mapsUrl,
    sameAs: [b.mapsUrl, official.facebook],
    parentOrganization: { "@id": ORG_ID },
  };
}

/** Site-wide graph: the brand, the official website and both branches, tied together by @id and sameAs. */
export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: brand.name,
        alternateName: ["KAI RICHY DIAMOND", "RICHY GOLD"],
        url: `${siteUrl}/`,
        logo: { "@type": "ImageObject", url: `${siteUrl}${brand.logoArtwork.src}`, width: brand.logoArtwork.width, height: brand.logoArtwork.height },
        image: `${siteUrl}${brand.logoArtwork.src}`,
        description: brand.taglineEn,
        sameAs: [official.facebook, official.line, ...branches.map((b) => b.mapsUrl)],
        contactPoint: branches.map((b) => ({
          "@type": "ContactPoint",
          telephone: b.phoneHref.replace("tel:", ""),
          contactType: "customer service",
          areaServed: "TH",
          availableLanguage: ["th", "en"],
        })),
        subOrganization: branches.map((b) => ({ "@id": branchId(b) })),
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: `${siteUrl}/`,
        name: brand.name,
        inLanguage: "th-TH",
        publisher: { "@id": ORG_ID },
      },
      ...branches.map(branchJsonLd),
    ],
  };
}
