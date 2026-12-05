import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getUpdatedAt, getVisibleProducts } from "@/lib/catalog";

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
  const updatedAt = await getUpdatedAt();
  const products = (await getVisibleProducts())
    .filter((p) => p.status === "published") // never list draft/preview records
    .map((p) => ({ url: `${base}/products/${p.slug}`, ...(updatedAt[p.id] ? { lastModified: new Date(updatedAt[p.id]) } : {}) }));
  // The collection page changes whenever a product does. Other pages have no reliable date, so none is given.
  const latest = products.reduce<Date | undefined>((m, p) => (p.lastModified && (!m || p.lastModified > m) ? p.lastModified : m), undefined);
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, ...(path === "/products" && latest ? { lastModified: latest } : {}) })),
    ...products,
  ];
}
