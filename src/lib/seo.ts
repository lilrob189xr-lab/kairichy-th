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

/** A page title as written in page metadata. Plain strings get the layout template "%s | KAI RICHY"; `absolute` does not. */
export type PageTitle = string | { absolute: string };

/** The title exactly as Next.js renders it in <title>, so og:title and twitter:title always match it. */
export const resolveTitle = (title: PageTitle) => (typeof title === "string" ? `${title} | ${siteName}` : title.absolute);

/** Site-wide defaults for the root layout (used only by pages that do not call pageSocial, such as the 404 page). */
export function defaultSocial(title: string, description: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { ...baseOpenGraph, title, description, images: [defaultShareImage] },
    twitter: { card: "summary_large_image", title, description, images: [defaultShareImage] },
  };
}

/**
 * Canonical URL, og:url, share image, and explicit og/twitter title and description for one page.
 * `path` is site-relative ("/about"); Next.js resolves it against metadataBase (NEXT_PUBLIC_SITE_URL), so canonical
 * and og:url always point at the same address. Pass the page's own title and description so the social tags match them.
 */
export function pageSocial(
  path: string,
  { title, description, image = defaultShareImage }: { title: PageTitle; description?: string; image?: ShareImage },
): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  const resolved = resolveTitle(title);
  const desc = description ? { description } : {};
  return {
    alternates: { canonical: path },
    openGraph: { ...baseOpenGraph, url: path, title: resolved, ...desc, images: [image] },
    twitter: { card: "summary_large_image", title: resolved, ...desc, images: [image] },
  };
}

/**
 * Site icons for the browser tab and Google search results. Google asks for a square favicon whose side is a multiple
 * of 48 px (48, 96, 144, 192 ...), so the 48 px entry in /favicon.ico and the 192 px PNG are declared explicitly
 * alongside the 512 px app icon.
 */
export const siteIcons: Metadata["icons"] = {
  icon: [
    { url: "/favicon.ico", sizes: "48x48" },
    { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
  ],
  apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
};
