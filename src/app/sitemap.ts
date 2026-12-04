import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getVisibleProducts } from "@/lib/catalog";

const base = siteUrl;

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
    "/richy-gold",
    "/we-buy",
    "/about",
    "/locations",
    "/contact",
  ];
  const products = (await getVisibleProducts())
    .filter((p) => p.status === "published") // never list draft/preview records
    .map((p) => ({ url: `${base}/products/${p.slug}` }));
  return [...pages.map((path) => ({ url: `${base}${path}` })), ...products];
}
