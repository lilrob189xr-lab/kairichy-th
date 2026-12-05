import type { Metadata } from "next";
import type { PageSeo } from "@/data/en-pages";
import { LOCALE_PAIRS, localeAlternates } from "@/lib/i18n-routes";

/** Metadata for an English page: title, description, canonical + hreflang, Open Graph and Twitter card. */
export function enMetadata(thPath: string, seo: PageSeo): Metadata {
  const pair = LOCALE_PAIRS.find((p) => p.th === thPath)!;
  const image = { url: seo.ogImage.src, width: seo.ogImage.width, height: seo.ogImage.height, alt: seo.ogImage.alt };
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: localeAlternates(thPath, "en"),
    openGraph: {
      type: "website", locale: "en_GB", alternateLocale: ["th_TH"], siteName: "KAI RICHY",
      title: seo.title, description: seo.description, url: pair.en, images: [image],
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [seo.ogImage.src] },
  };
}
