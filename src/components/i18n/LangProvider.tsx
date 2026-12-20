"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { counterpartOf, isEnPath, isPairedThPath, normalizePathname } from "@/lib/i18n-routes";

export type Lang = "th" | "en";
/** Default language. V5 content is Thai-first; change to "en" to start in English like the static Redesign. */
export const DEFAULT_LANG: Lang = "th";
const STORAGE_KEY = "kr-lang";

interface LangCtx {
  lang: Lang;
  toggle: () => void;
  /** Show a short toast message (used by the LINE button). */
  notify: (message: string) => void;
}

const LangContext = createContext<LangCtx>({ lang: DEFAULT_LANG, toggle: () => {}, notify: () => {} });

export const useLang = () => useContext(LangContext);

export function LangProvider({ children }: { children: ReactNode }) {
  const pathname = normalizePathname(usePathname());
  const router = useRouter();
  // Pages with a separate English URL (src/lib/i18n-routes.ts) take their language from the URL, so the server HTML
  // is already in the right language for search engines. Other pages keep the saved on-page choice as before.
  const urlLang: Lang | null = isEnPath(pathname) ? "en" : isPairedThPath(pathname) ? "th" : null;
  const [savedLang, setLang] = useState<Lang>(DEFAULT_LANG);
  const lang: Lang = urlLang ?? savedLang;
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read the saved choice after hydration so server and client markup match.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "th" || saved === "en") setLang(saved);
    } catch {}
  }, []);

  // Visiting an English URL counts as choosing English (and a Thai one as Thai) for the Thai-only pages that follow.
  useEffect(() => {
    if (!urlLang) return;
    setLang(urlLang);
    try { localStorage.setItem(STORAGE_KEY, urlLang); } catch {}
  }, [urlLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggle = useCallback(() => {
    const next: Lang = lang === "th" ? "en" : "th";
    setLang(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
    // Paired page: go to the same page in the other language (keeps the #section if any).
    const target = counterpartOf(pathname);
    if (target) router.push(target + (typeof window !== "undefined" ? window.location.hash : ""));
  }, [lang, pathname, router]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <LangContext.Provider value={{ lang, toggle, notify }}>
      {children}
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </LangContext.Provider>
  );
}

/** Inline bilingual text. Falls back to Thai when no English is given (only owner-approved English is translated). */
export function T({ th, en }: { th: ReactNode; en?: ReactNode }) {
  const { lang } = useLang();
  return <>{lang === "en" && en !== undefined ? en : th}</>;
}

/** TH / EN switch. The label shows the language you will switch to. On pages with an English URL it is a real link
 *  (crawlable, works without JavaScript) to the same page in the other language; elsewhere it switches the text in place. */
export function LangToggle() {
  const { lang, toggle } = useLang();
  const pathname = normalizePathname(usePathname());
  const target = counterpartOf(pathname);
  const label = lang === "th" ? "EN" : "TH";
  const aria = lang === "th" ? "Switch to English" : "เปลี่ยนเป็นภาษาไทย";
  if (target) {
    return (
      <a
        className="lang-toggle" href={target} hrefLang={lang === "th" ? "en" : "th"} aria-label={aria}
        // English pages: the Thai label is read with a Thai voice (WCAG 3.1.2). Thai pages render exactly as before.
        {...(lang === "en" ? { lang: "th" } : {})}
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); toggle(); }}
      >
        {label}
      </a>
    );
  }
  return (
    <button type="button" className="lang-toggle" onClick={toggle} aria-label={aria} {...(lang === "en" ? { lang: "th" } : {})}>
      {label}
    </button>
  );
}
