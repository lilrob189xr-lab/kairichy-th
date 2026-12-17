import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";

/**
 * Thai ↔ English page pairs. Only pages listed here have an English URL; every other page is Thai-only
 * (its TH/EN switch keeps the previous on-page behaviour). Add a pair here when a new English page is approved.
 */
export const LOCALE_PAIRS: { th: string; en: string }[] = [
  { th: "/", en: "/en" },
  { th: "/we-buy", en: "/en/we-buy" },
  { th: "/locations", en: "/en/locations" },
  { th: "/services/x-ray", en: "/en/services/x-ray" },
  { th: "/about", en: "/en/about" },
  { th: "/contact", en: "/en/contact" },
  { th: "/products", en: "/en/products" },
  { th: "/services", en: "/en/services" },
  { th: "/services/gold-melting", en: "/en/services/gold-melting" },
  { th: "/services/consignment", en: "/en/services/consignment" },
];

const strip = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export const isEnPath = (pathname: string) => LOCALE_PAIRS.some((p) => p.en === strip(pathname));
export const isPairedThPath = (pathname: string) => LOCALE_PAIRS.some((p) => p.th === strip(pathname));

/** The same page in the other language, or null if the page has no counterpart. */
export function counterpartOf(pathname: string): string | null {
  const path = strip(pathname);
  const pair = LOCALE_PAIRS.find((p) => p.th === path || p.en === path);
  if (!pair) return null;
  return pair.th === path ? pair.en : pair.th;
}

/** Map an internal href to the given language, keeping ?query and #hash. Hrefs without an English page are unchanged. */
export function localizeHref(href: string, lang: "th" | "en"): string {
  if (!href.startsWith("/")) return href;
  const m = href.match(/^([^?#]*)(.*)$/)!;
  const path = strip(m[1] || "/");
  const rest = m[2];
  const pair = LOCALE_PAIRS.find((p) => p.th === path || p.en === path);
  if (!pair) return href;
  return (lang === "en" ? pair.en : pair.th) + rest;
}

/** True for an internal href whose page exists only in Thai (no English pair). Used to mark such links hreflang="th". */
export function isThaiOnlyHref(href: string): boolean {
  if (!href.startsWith("/")) return false;
  const path = strip(href.match(/^([^?#]*)/)![1] || "/");
  return !LOCALE_PAIRS.some((p) => p.th === path || p.en === path);
}

/**
 * canonical + hreflang for a paired page. Thai is the x-default (the site's primary language).
 * Absolute URLs so the tags are correct whatever metadataBase resolves to.
 */
export function localeAlternates(thPath: string, current: "th" | "en"): Metadata["alternates"] {
  const pair = LOCALE_PAIRS.find((p) => p.th === thPath);
  if (!pair) throw new Error(`No English pair for ${thPath}`);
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
