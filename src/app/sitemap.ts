import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getVisibleProducts } from "@/lib/catalog";

const base = siteUrl;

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
  const products = getVisibleProducts()
    .filter((p) => p.status === "published") // never list draft/preview records
    .map((p) => ({ url: `${base}/products/${p.slug}` }));
  return [...pages.map((path) => ({ url: `${base}${path}` })), ...products];
}
