"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// GA4 Measurement ID. When it is not set, this component renders nothing
// and adds no listeners, so the site behaves exactly as before.
const gaId = process.env.NEXT_PUBLIC_GA_ID;

// Only the live site reports to GA4, so visits to Vercel previews and *.vercel.app stay out of the reports.
const liveHosts = ["www.kairichy.com", "kairichy.com"];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

type Branch = "central_floresta" | "richy_gold_naka" | "unknown";

const phoneBranch = (href: string): Branch =>
  href.includes("934159898") ? "central_floresta" : href.includes("829744242") ? "richy_gold_naka" : "unknown";

const mapsBranch = (href: string): Branch =>
  href.includes("MbSLxKoVR9PvHVa8A") ? "central_floresta" : href.includes("i1pFU2b1dgCZgCMR6") ? "richy_gold_naka" : "unknown";

type ContactLocation =
  | "floating_contact"
  | "mobile_dock"
  | "header_cta"
  | "header_menu"
  | "footer"
  | "product_card"
  | "product_detail_mobile"
  | "page_content";

/** Where on the page the clicked contact link sits, so the same channel can be compared by placement. */
const getContactLocation = (el: Element): ContactLocation =>
  el.closest(".fc") ? "floating_contact"
  : el.closest(".dock") ? "mobile_dock"
  : el.closest(".site-header .header-cta") ? "header_cta"
  : el.closest(".site-header .mobile-actions") ? "header_menu"
  : el.closest("footer.site-footer") ? "footer"
  : el.closest(".pcard") ? "product_card"
  : el.closest(".pdetail__mobile-cta") ? "product_detail_mobile"
  : "page_content";

/** Loads GA4 and sends conversion clicks: LINE, WhatsApp, phone, Google Maps directions and Google review. */
export default function GoogleAnalytics() {
  const pathname = usePathname() ?? "";
  // /admin has a strict Content-Security-Policy that blocks Google scripts, so GA4 stays off there.
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  // The host is known only in the browser, so GA4 starts after mount.
  const [isLiveHost, setIsLiveHost] = useState(false);
  useEffect(() => setIsLiveHost(liveHosts.includes(window.location.hostname)), []);
  const enabled = Boolean(gaId) && isLiveHost && !isAdmin;

  useEffect(() => {
    if (!enabled) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href) return;
      const page_path = window.location.pathname;
      const link_url = anchor.href;
      // Visible text of the clicked link, so "นำทาง" and "อ่านรีวิวลูกค้าบน Google" (same Maps URL) can be told apart.
      const link_text = (anchor.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
      const contact_location = getContactLocation(anchor);

      // Homepage hero links name an extra event, sent alongside the channel event below. No customer data.
      const heroEvent = anchor.getAttribute("data-ga-event");
      if (heroEvent) window.gtag?.("event", heroEvent, { link_url, page_path, contact_location: "home_hero" });

      if (href.includes("line.me")) {
        window.gtag?.("event", "line_click", {
          link_url,
          link_text,
          page_path,
          contact_location,
        });
      } else if (href.includes("wa.me") || href.includes("whatsapp.com")) {
        window.gtag?.("event", "whatsapp_click", { link_url, link_text, page_path, contact_location });
      } else if (href.startsWith("tel:")) {
        window.gtag?.("event", "phone_click", {
          phone_number: href.slice("tel:".length),
          branch: phoneBranch(href),
          page_path,
          contact_location,
        });
      } else if (href.includes("g.page/r/") || href.includes("search.google.com/local/writereview")) {
        window.gtag?.("event", "google_review_click", { link_url, link_text, page_path, contact_location });
      } else if (href.includes("maps.app.goo.gl") || href.includes("google.com/maps")) {
        // The branch "read customer reviews on Google" links point at the same Maps URL as directions; route them by text.
        if (/รีวิว|review/i.test(link_text)) {
          window.gtag?.("event", "google_review_click", { link_url, link_text, branch: mapsBranch(href), page_path, contact_location });
        } else {
          window.gtag?.("event", "directions_click", { link_url, link_text, branch: mapsBranch(href), page_path, contact_location });
        }
      }
    };

    // Capture phase, so a click is still counted if a component stops propagation.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [enabled]);

  if (!enabled || !gaId) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function gtag(){window.dataLayer.push(arguments);};
window.gtag("js", new Date());
window.gtag("config", ${JSON.stringify(gaId)});`}
      </Script>
    </>
  );
}
