"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useLang } from "./LangProvider";
import { isThaiOnlyHref, localizeHref } from "@/lib/i18n-routes";

/** next/link that points to the English URL of a page when the visitor is reading in English and that page has one
 *  (src/lib/i18n-routes.ts). All other hrefs are passed through unchanged; for English readers, a link to a page that
 *  exists only in Thai is marked hrefLang="th" so the language change is explicit. Thai output is unchanged. */
export default function LocalLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { lang } = useLang();
  const thaiOnly = lang === "en" && isThaiOnlyHref(href);
  return <Link href={localizeHref(href, lang)} {...(thaiOnly ? { hrefLang: "th" } : {})} {...rest} />;
}
