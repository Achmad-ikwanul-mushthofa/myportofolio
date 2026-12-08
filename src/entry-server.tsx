/**
 * Build-time renderer (bundled with `vite build --ssr src/entry-server.tsx`, used by scripts/prerender.mjs).
 * Produces the static, crawlable HTML of each language page plus the SEO head, sitemap, robots and 404 page.
 */
import { renderToStaticMarkup } from "react-dom/server";
import type { Lang, SiteContent } from "./content/types";
import ClassicView from "./ui/ClassicView";
import { build404, buildHead, buildRobots, buildSitemap, safeJson, type SeoEnv } from "./seo/head";

export { build404, buildRobots, buildSitemap, safeJson };
export type { SeoEnv };

export { defaultContent } from "./content/defaultContent";
export { fetchLiveContent } from "./content/fetchContent";

export function render(content: SiteContent, lang: Lang, env: SeoEnv) {
  return {
    html: renderToStaticMarkup(<ClassicView content={content} lang={lang} variant="page" />),
    head: buildHead(content, lang, env),
  };
}
