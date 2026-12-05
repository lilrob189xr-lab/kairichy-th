import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getVisibleProducts } from "@/lib/catalog";
import { LOCALE_PAIRS } from "@/lib/i18n-routes";

const base = siteUrl;
const abs = (path: string) => (path === "/" ? `${base}/` : `${base}${path}`);

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "",
    "/products",
    "/categories",
    "/services",
    "/services/x-ray",
    "/services/gold-melting",
    "/richy-gold",
    "/we-buy",
    "/about",
    "/locations",
    "/contact",
  ];
  // Pages with an English version list both URLs with hreflang alternates (same set as the page <head>).
  const entry = (path: string): MetadataRoute.Sitemap[number] => {
    const pair = LOCALE_PAIRS.find((p) => p.th === (path || "/"));
    return pair
      ? { url: `${base}${path}`, alternates: { languages: { th: abs(pair.th), en: abs(pair.en), "x-default": abs(pair.th) } } }
      : { url: `${base}${path}` };
  };
  const english = LOCALE_PAIRS.map((p) => ({
    url: abs(p.en),
    alternates: { languages: { th: abs(p.th), en: abs(p.en), "x-default": abs(p.th) } },
  }));
  const products = getVisibleProducts()
    .filter((p) => p.status === "published") // never list draft/preview records
    .map((p) => ({ url: `${base}/products/${p.slug}` }));
  return [...pages.map(entry), ...english, ...products];
}
