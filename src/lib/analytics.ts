// Google Analytics 4 for the public site.
//
// Rules this file enforces:
// - GA loads only when NEXT_PUBLIC_GA_MEASUREMENT_ID is set AND the visitor has accepted
//   analytics cookies in the consent banner (PDPA). Nothing is sent before that.
// - Never on /admin (its CSP blocks third-party scripts, and staff visits are not traffic).
// - No personal data: URLs keep only the path plus utm_* and `category`; no user id,
//   no form text, Google signals and ad personalisation are off.
// - One page_view per page: sent manually (send_page_view: false) when the path changes.

type Params = Record<string, unknown>;
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const rawId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
/** The GA4 Measurement ID, or "" when unset or malformed (GA then stays off). */
export const GA_ID = /^G-[A-Z0-9]{4,20}$/.test(rawId) ? rawId : "";

export type Consent = "granted" | "denied";
const CONSENT_KEY = "kr-analytics-consent";
const CONSENT_EVENT = "kr:analytics-consent";
/** Fired to reopen the consent banner (footer "cookie settings" link). */
export const CONSENT_OPEN_EVENT = "kr:analytics-consent-open";

/** Paths GA must never run on. */
export const isExcludedPath = (path: string) => path === "/admin" || path.startsWith("/admin/");

/** Query parameters allowed through to GA: campaign tags and the catalog category filter. */
const KEEP_PARAM = (k: string) => k.startsWith("utm_") || k === "category";

/** origin + path + allowed query only. Drops everything else (tokens, emails, phone numbers, fbclid...). */
export function sanitizeUrl(href: string): string {
  try {
    const u = new URL(href);
    const kept = new URLSearchParams();
    u.searchParams.forEach((v, k) => { if (KEEP_PARAM(k)) kept.append(k, v.slice(0, 100)); });
    const q = kept.toString();
    return `${u.origin}${u.pathname}${q ? `?${q}` : ""}`;
  } catch {
    return "";
  }
}

/** Referrers are reduced to origin + path (another site's query string may carry personal data). */
const sanitizeReferrer = (href: string) => {
  try { const u = new URL(href); return `${u.origin}${u.pathname}`; } catch { return ""; }
};

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try { localStorage.setItem(CONSENT_KEY, value); } catch {}
  if (value === "denied") disableAnalytics();
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}

export function onConsentChange(fn: (v: Consent) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Consent>).detail);
  window.addEventListener(CONSENT_EVENT, h);
  return () => window.removeEventListener(CONSENT_EVENT, h);
}

let ready = false;
let lastPagePath: string | null = null;
let lastLocation = "";
/** Events that must follow the page_view of the page they belong to (e.g. view_item). */
let pending: { path: string; name: string; params: Params }[] = [];

const gtag: Gtag = (...args) => window.gtag?.(...args);

/** Sets up gtag (queue only; the script tag itself is rendered by <GoogleAnalytics />). */
export function enableAnalytics() {
  if (ready || !GA_ID || typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  // gtag must push the `arguments` object itself, as Google's snippet does.
  window.gtag = function gtagShim() { window.dataLayer!.push(arguments); } as Gtag; // eslint-disable-line prefer-rest-params
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = false;
  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("js", new Date());
  gtag("config", GA_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  ready = true;
}

/** Stops GA for the rest of the visit and removes its cookies (consent withdrawn). */
export function disableAnalytics() {
  pending = [];
  if (!GA_ID || typeof window === "undefined") return;
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
  if (ready) gtag("consent", "update", { analytics_storage: "denied" });
  ready = false;
  lastPagePath = null;
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (name === "_ga" || name.startsWith("_ga_")) {
      domains.forEach((d) => { document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`; });
    }
  });
}

const allowed = () => !!GA_ID && typeof window !== "undefined" && !isExcludedPath(location.pathname) && readConsent() === "granted";

/** One page_view per path change; repeated calls for the same path (React Strict Mode, re-renders) are ignored. */
export function trackPageView(path: string) {
  if (!allowed() || !ready || path === lastPagePath) return;
  lastPagePath = path;
  const pageLocation = sanitizeUrl(location.href);
  const referrer = lastLocation || sanitizeReferrer(document.referrer);
  // `set` makes every later event on this page (clicks) use the cleaned URL too.
  gtag("set", { page_location: pageLocation, page_referrer: referrer, page_title: document.title });
  gtag("event", "page_view", { page_location: pageLocation, page_referrer: referrer, page_title: document.title });
  lastLocation = pageLocation;
  const due = pending.filter((e) => e.path === path);
  pending = pending.filter((e) => e.path !== path);
  due.forEach((e) => gtag("event", e.name, e.params));
}

/** Sends an event now (clicks). With afterPageView, waits until this page's page_view has been sent. */
export function trackEvent(name: string, params: Params = {}, { afterPageView = false } = {}) {
  if (!allowed()) return;
  const path = location.pathname;
  if (!ready || (afterPageView && lastPagePath !== path)) {
    pending = [...pending.filter((e) => !(e.path === path && e.name === name)), { path, name, params }];
    return;
  }
  gtag("event", name, params);
}
