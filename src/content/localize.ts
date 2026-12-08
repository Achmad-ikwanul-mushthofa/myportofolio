import type { Lang, Localized, LocalizedList } from "./types";

/** Pick the text for `lang`, falling back to English when the translation is empty. */
export function loc(value: Localized | undefined | null, lang: Lang): string {
  if (!value) return "";
  const v = value[lang]?.trim();
  return v ? value[lang] : value.en ?? "";
}

/** Same as `loc` for string lists. */
export function locList(value: LocalizedList | undefined | null, lang: Lang): string[] {
  if (!value) return [];
  const v = value[lang]?.filter((s) => s.trim().length > 0) ?? [];
  return v.length ? v : (value.en ?? []).filter((s) => s.trim().length > 0);
}

/** Turn a site-relative path into an absolute URL (for SEO tags / JSON-LD). Absolute URLs pass through. */
export function absoluteUrl(pathOrUrl: string, siteUrl: string): string {
  if (!pathOrUrl) return "";
  if (/^(https?:)?\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("data:")) return pathOrUrl;
  const base = siteUrl.replace(/\/+$/, "");
  return `${base}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** Encode a public asset path that may contain spaces or other unsafe characters. */
export function assetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (/^(https?:)?\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("data:") || pathOrUrl.startsWith("blob:")) {
    return pathOrUrl;
  }
  return encodeURI(decodeURI(pathOrUrl));
}

/** wa.me link with an optional prefilled message. */
export function whatsappUrl(number: string, message?: string): string {
  const digits = (number || "").replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
