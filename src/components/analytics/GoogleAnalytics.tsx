"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { GA_ID, enableAnalytics, isExcludedPath, onConsentChange, readConsent, trackPageView, type Consent } from "@/lib/analytics";

/**
 * Loads GA4 only after the visitor accepts analytics cookies, never on /admin,
 * and sends one page_view per path (including client-side navigation).
 */
export default function GoogleAnalytics() {
  const pathname = usePathname() || "/";
  const [consent, setConsent] = useState<Consent | null>(null);

  useEffect(() => {
    setConsent(readConsent());
    return onConsentChange(setConsent);
  }, []);

  const on = !!GA_ID && consent === "granted" && !isExcludedPath(pathname);

  useEffect(() => {
    if (!on) return;
    enableAnalytics();
    trackPageView(pathname);
  }, [on, pathname]);

  if (!on) return null;
  return <Script id="ga4" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
