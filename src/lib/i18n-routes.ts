import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";
import { isEnProductSlug } from "@/lib/en-products";
import { isEnArticleSlug } from "@/lib/en-article-slugs";

/**
 * Thai ↔ English page pairs. Only pages listed here have an English URL; every other page is Thai-only
 * (its TH/EN switch keeps the previous on-page behaviour). Add a pair here when a new English page is approved.
 * Product pages are paired by pattern instead (/products/<slug> ↔ /en/products/<slug>), see src/lib/en-products.ts,
 * and so are guides (/articles/<slug> ↔ /en/articles/<slug>), see src/lib/en-article-slugs.ts.
 */
export const LOCALE_PAIRS: { th: string; en: string }[] = [
  { th: "/", en: "/en" },
  { th: "/we-buy", en: "/en/we-buy" },
  { th: "/locations", en: "/en/locations" },
  { th: "/services/x-ray", en: "/en/services/x-ray" },
  { th: "/about", en: "/en/about" },
  { th: "/contact", en: "/en/contact" },
  { th: "/privacy", en: "/en/privacy" },
  { th: "/terms", en: "/en/terms" },
  { th: "/products", en: "/en/products" },
  { th: "/services", en: "/en/services" },
  { th: "/services/gold-melting", en: "/en/services/gold-melting" },
  { th: "/services/consignment", en: "/en/services/consignment" },
  { th: "/richy-gold", en: "/en/richy-gold" },
  { th: "/pawn-ticket", en: "/en/pawn-ticket" },
  { th: "/articles", en: "/en/articles" },
  { th: "/categories", en: "/en/categories" },
  { th: "/categories/gold", en: "/en/categories/gold" },
  { th: "/categories/diamond", en: "/en/categories/diamond" },
];

/**
 * Normalize Next.js App Router pathnames so server/ISR rendering (which can pass "/index" for "/"
 * on Vercel ISR revalidation) matches client hydration ("/").
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname || pathname === "/index" || pathname === "/index.html") return "/";
  const cleaned = pathname.replace(/\/index(?:\.html)?$/, "");
  return cleaned || "/";
}

const strip = (p: string) => {
  const n = normalizePathname(p);
  return n.length > 1 ? n.replace(/\/+$/, "") : n;
};

/** Product pages pair by pattern: /products/<slug> ↔ /en/products/<slug>, only for slugs listed in en-products.ts. */
const productPair = (path: string): { th: string; en: string } | undefined => {
  const m = path.match(/^(?:\/en)?\/products\/([^/]+)$/);
  return m && isEnProductSlug(m[1]) ? { th: `/products/${m[1]}`, en: `/en/products/${m[1]}` } : undefined;
};

/** Guides pair by pattern too: /articles/<slug> ↔ /en/articles/<slug>, only for slugs listed in en-article-slugs.ts. */
const articlePair = (path: string): { th: string; en: string } | undefined => {
  const m = path.match(/^(?:\/en)?\/articles\/([^/]+)$/);
  return m && isEnArticleSlug(m[1]) ? { th: `/articles/${m[1]}`, en: `/en/articles/${m[1]}` } : undefined;
};

/** The Thai/English pair a path belongs to (either side), if any. */
const pairOf = (path: string) => LOCALE_PAIRS.find((p) => p.th === path || p.en === path) ?? productPair(path) ?? articlePair(path);

export const isEnPath = (pathname: string) => {
  const path = strip(pathname);
  return pairOf(path)?.en === path;
};
export const isPairedThPath = (pathname: string) => {
  const path = strip(pathname);
  return pairOf(path)?.th === path;
};

/** The same page in the other language, or null if the page has no counterpart. */
export function counterpartOf(pathname: string): string | null {
  const path = strip(pathname);
  const pair = pairOf(path);
  if (!pair) return null;
  return pair.th === path ? pair.en : pair.th;
}

/** Map an internal href to the given language, keeping ?query and #hash. Hrefs without an English page are unchanged. */
export function localizeHref(href: string, lang: "th" | "en"): string {
  if (!href.startsWith("/")) return href;
  const m = href.match(/^([^?#]*)(.*)$/)!;
  const path = strip(m[1] || "/");
  const rest = m[2];
  const pair = pairOf(path);
  if (!pair) return href;
  return (lang === "en" ? pair.en : pair.th) + rest;
}

/** True for an internal href whose page exists only in Thai (no English pair). Used to mark such links hreflang="th". */
export function isThaiOnlyHref(href: string): boolean {
  if (!href.startsWith("/")) return false;
  const path = strip(href.match(/^([^?#]*)/)![1] || "/");
  return !pairOf(path);
}

/**
 * canonical + hreflang for a paired page. Thai is the x-default (the site's primary language).
 * Absolute URLs so the tags are correct whatever metadataBase resolves to.
 */
export function localeAlternates(thPath: string, current: "th" | "en"): Metadata["alternates"] {
  const pair = pairOf(thPath);
  if (!pair || pair.th !== thPath) throw new Error(`No English pair for ${thPath}`);
  const abs = (p: string) => (p === "/" ? siteUrl + "/" : siteUrl + p);
  return {
    canonical: abs(current === "en" ? pair.en : pair.th),
    languages: { th: abs(pair.th), en: abs(pair.en), "x-default": abs(pair.th) },
  };
}

/** Thai paired pages: keep the page's own metadata (pageSocial) and add the hreflang links to its English page. */
export function withLanguages<M extends Pick<Metadata, "alternates">>(thPath: string, meta: M): M {
  return { ...meta, alternates: { ...meta.alternates, languages: localeAlternates(thPath, "th")!.languages } };
}
