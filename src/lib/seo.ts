import type { Metadata } from "next";
import { siteName } from "@/lib/site";

/** Branded default share image (1200x630), used when a page has no approved photo of its own. */
export const defaultShareImage = {
  url: "/images/brand/og-default.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "โลโก้ KAI RICHY Diamond บนพื้นสีเขียวมรกต พร้อมข้อความ The Art of Timeless Value",
};

export type ShareImage = { url: string; width: number; height: number; alt: string; type?: string };

/**
 * Open Graph fields every page shares. A page that sets its own `openGraph` replaces the layout's object
 * instead of merging with it, so these must be repeated in every page-level `openGraph`.
 */
const baseOpenGraph = { type: "website", locale: "th_TH", siteName } as const;

/** Site-wide defaults for the root layout. */
export const defaultSocial: Pick<Metadata, "openGraph" | "twitter"> = {
  openGraph: { ...baseOpenGraph, images: [defaultShareImage] },
  twitter: { card: "summary_large_image", images: [defaultShareImage] },
};

/**
 * Canonical URL, og:url and share image for one page. `path` is site-relative ("/about"); Next.js resolves it
 * against metadataBase (NEXT_PUBLIC_SITE_URL), so canonical and og:url always point at the same address.
 * Titles and descriptions are not set here: Next.js fills og/twitter title and description from the page's own.
 */
export function pageSocial(path: string, image: ShareImage = defaultShareImage): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  return {
    alternates: { canonical: path },
    openGraph: { ...baseOpenGraph, url: path, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}
