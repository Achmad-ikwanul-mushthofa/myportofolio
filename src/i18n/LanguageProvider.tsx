import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang } from "../content/types";
import { strings, type Strings } from "./strings";

const STORAGE_KEY = "lang";

/** URL path for each language. `/` is English, `/id/` is Indonesian (prerendered separately for SEO). */
export const LANG_PATH: Record<Lang, string> = { en: "/", id: "/id/" };

function langFromPath(pathname: string): Lang | null {
  if (/^\/id(\/|$)/.test(pathname)) return "id";
  return null;
}

/**
 * Initial language: URL path (/id/) → saved preference → browser language → English.
 * On the server (prerender) pass the language explicitly instead.
 */
export function detectInitialLang(): Lang {
  if (typeof window === "undefined") return "en";
  const fromPath = langFromPath(window.location.pathname);
  if (fromPath) return fromPath;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "id") return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = (window.navigator.languages?.[0] || window.navigator.language || "").toLowerCase();
  return nav.startsWith("id") || nav.startsWith("ms") ? "id" : "en";
}

interface LanguageContextValue {
  lang: Lang;
  t: Strings;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function syncDocument(lang: Lang) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  const { pathname, search, hash } = window.location;
  // Only rewrite the URL on the public site pages (never on /admin/).
  if (pathname === "/" || pathname === "/id" || pathname === "/id/" || pathname === "/index.html") {
    const target = LANG_PATH[lang];
    if (pathname !== target) window.history.replaceState(window.history.state, "", `${target}${search}${hash}`);
  }
}

export function LanguageProvider({ initialLang, children }: { initialLang: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    syncDocument(lang);
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === "en" ? "id" : "en";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ lang, t: strings[lang], setLang, toggleLang }), [lang, setLang, toggleLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return { lang: "en", t: strings.en, setLang: () => undefined, toggleLang: () => undefined };
  }
  return ctx;
}
