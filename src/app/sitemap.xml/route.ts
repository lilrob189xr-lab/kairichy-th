import { siteUrl } from "@/lib/site";
import { getUpdatedAt, getVisibleProducts } from "@/lib/catalog";
import { articles } from "@/data/articles";
import { LOCALE_PAIRS } from "@/lib/i18n-routes";
import { englishProductOf } from "@/lib/en-product-page";

/*
 * /sitemap.xml, written by hand instead of with app/sitemap.ts: Next's generator puts <image:image> before
 * <lastmod>, but the sitemap 0.9 schema requires loc, lastmod, changefreq, priority first and extension
 * elements (image:image, xhtml:link) after them. Same URLs and data as before.
 */

// Catalog pages are rebuilt from the database at most every 5 minutes (ISR).
export const revalidate = 300;

type Entry = { url: string; lastModified?: Date; languages?: Record<string, string>; images?: string[] };

const base = siteUrl;
// Same form as the rendered <head> hreflang links.
const abs = (path: string) => `${base}${path === "/" ? "" : path}`;

// Thai pages that have an English version list both URLs as hreflang alternates (x-default = Thai).
const languagesFor = (thPath: string) => {
  const pair = LOCALE_PAIRS.find((p) => p.th === (thPath || "/"));
  return pair ? { languages: { th: abs(pair.th), en: abs(pair.en), "x-default": abs(pair.th) } } : {};
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

function renderEntry(e: Entry): string {
  const parts = [`<url>`, `<loc>${esc(e.url)}</loc>`];
  if (e.lastModified) parts.push(`<lastmod>${e.lastModified.toISOString()}</lastmod>`);
  for (const [lang, href] of Object.entries(e.languages ?? {})) {
    parts.push(`<xhtml:link rel="alternate" hreflang="${esc(lang)}" href="${esc(href)}" />`);
  }
  for (const src of e.images ?? []) {
    parts.push(`<image:image>`, `<image:loc>${esc(src)}</image:loc>`, `</image:image>`);
  }
  parts.push(`</url>`);
  return parts.join("\n");
}

async function entries(): Promise<Entry[]> {
  const pages = [
    "",
    "/products",
    "/categories",
    "/categories/gold",
    "/categories/diamond",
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
    "/privacy",
    "/articles",
  ];
  const updatedAt = await getUpdatedAt();
  const published = (await getVisibleProducts()).filter((p) => p.status === "published"); // never list draft/preview records
  // Products with an English page list both URLs as hreflang alternates (x-default = Thai), like the paired pages.
  const productLanguages = (slug: string) => ({
    languages: { th: abs(`/products/${slug}`), en: abs(`/en/products/${slug}`), "x-default": abs(`/products/${slug}`) },
  });
  const products: Entry[] = published.map((p) => ({
    url: `${base}/products/${p.slug}`,
    ...(updatedAt[p.id] ? { lastModified: new Date(updatedAt[p.id]) } : {}),
    ...(englishProductOf(p) ? productLanguages(p.slug) : {}),
    // Image sitemap: the same public photos the product page shows (hidden photos never reach the catalog),
    // skipped while the owner has not confirmed which photos belong to the product (same rule as the share image).
    ...(p.verification !== "photo-needs-owner-confirmation" && p.images.length > 0
      ? { images: p.images.map((im) => `${base}${im.src}`) }
      : {}),
  }));
  const enProducts: Entry[] = published
    .filter((p) => englishProductOf(p))
    .map((p) => ({
      url: `${base}/en/products/${p.slug}`,
      ...(updatedAt[p.id] ? { lastModified: new Date(updatedAt[p.id]) } : {}),
      ...productLanguages(p.slug),
      ...(p.verification !== "photo-needs-owner-confirmation" && p.images.length > 0
        ? { images: p.images.map((im) => `${base}${im.src}`) }
        : {}),
    }));
  // The collection page changes whenever a product does. Other pages have no reliable date, so none is given.
  const latest = products.reduce<Date | undefined>(
    (m, p) => (p.lastModified && (!m || p.lastModified > m) ? p.lastModified : m),
    undefined,
  );
  return [
    ...pages.map((path) => ({
      url: `${base}${path}`,
      ...(path === "/products" && latest ? { lastModified: latest } : {}),
      ...languagesFor(path),
    })),
    ...LOCALE_PAIRS.map((p) => ({ url: abs(p.en), ...languagesFor(p.th) })),
    // Guides: Thai and English pages list each other as hreflang alternates (x-default = Thai).
    ...articles.flatMap((a) => {
      const lastModified = new Date(`${a.published}T00:00:00+07:00`);
      const languages = { th: abs(`/articles/${a.slug}`), en: abs(`/en/articles/${a.slug}`), "x-default": abs(`/articles/${a.slug}`) };
      return [
        { url: `${base}/articles/${a.slug}`, lastModified, languages },
        { url: `${base}/en/articles/${a.slug}`, lastModified, languages },
      ];
    }),
    ...products,
    ...enProducts,
  ];
}

export async function GET(): Promise<Response> {
  const body = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
    ...(await entries()).map(renderEntry),
    `</urlset>`,
    ``,
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
