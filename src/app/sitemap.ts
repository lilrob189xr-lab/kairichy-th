import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getUpdatedAt, getVisibleProducts } from "@/lib/catalog";
import { articles } from "@/data/articles";
import { LOCALE_PAIRS } from "@/lib/i18n-routes";

const base = siteUrl;

// Thai pages that have an English version list both URLs as hreflang alternates (x-default = Thai).
const abs = (path: string) => `${base}${path === "/" ? "" : path}`; // same form as the rendered <head> hreflang links
const languagesFor = (thPath: string) => {
  const pair = LOCALE_PAIRS.find((p) => p.th === (thPath || "/"));
  return pair ? { alternates: { languages: { th: abs(pair.th), en: abs(pair.en), "x-default": abs(pair.th) } } } : {};
};

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    "",
    "/products",
    "/categories",
    "/services",
    "/services/x-ray",
    "/services/gold-melting",
    "/services/consignment",
    "/pawn-ticket",
    "/richy-gold",
    "/we-buy",
    "/about",
    "/locations",
    "/contact",
    "/articles",
  ];
  const updatedAt = await getUpdatedAt();
  const products = (await getVisibleProducts())
    .filter((p) => p.status === "published") // never list draft/preview records
    .map((p) => ({
      url: `${base}/products/${p.slug}`,
      ...(updatedAt[p.id] ? { lastModified: new Date(updatedAt[p.id]) } : {}),
      // Image sitemap: the same public photos the product page shows (hidden photos never reach the catalog),
      // skipped while the owner has not confirmed which photos belong to the product (same rule as the share image).
      ...(p.verification !== "photo-needs-owner-confirmation" && p.images.length > 0
        ? { images: p.images.map((im) => `${base}${im.src}`) }
        : {}),
    }));
  // The collection page changes whenever a product does. Other pages have no reliable date, so none is given.
  const latest = products.reduce<Date | undefined>((m, p) => (p.lastModified && (!m || p.lastModified > m) ? p.lastModified : m), undefined);
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, ...(path === "/products" && latest ? { lastModified: latest } : {}), ...languagesFor(path) })),
    ...LOCALE_PAIRS.map((p) => ({ url: abs(p.en), ...languagesFor(p.th) })),
    ...articles.map((a) => ({ url: `${base}/articles/${a.slug}`, lastModified: new Date(`${a.published}T00:00:00+07:00`) })),
    ...products,
  ];
}
