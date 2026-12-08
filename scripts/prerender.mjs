#!/usr/bin/env node
/**
 * Build step 3/3 — turn the client build into SEO-ready static pages:
 *   dist/index.html     English page: prerendered text version + SEO head (meta, Open Graph, JSON-LD) + content snapshot
 *   dist/id/index.html  Indonesian page
 *   dist/sitemap.xml, dist/robots.txt, dist/404.html
 *
 * Content: published rows from Supabase when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set,
 * otherwise (or if Supabase does not answer within 10 s) src/content/default-content.json.
 *
 * Usage: node scripts/prerender.mjs [--dist dist] [--ssr dist-ssr]
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const distDir = path.resolve(root, arg("dist", "dist"));
const ssrDir = path.resolve(root, arg("ssr", "dist-ssr"));

const env = loadEnv("production", root, "VITE_");
const siteUrl = (env.VITE_SITE_URL || "https://www.achmadikwanul.my.id").trim().replace(/\/+$/, "");
const supabaseUrl = (env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const supabaseKey = (env.VITE_SUPABASE_ANON_KEY || "").trim();

const entry = path.join(ssrDir, "entry-server.js");
const { render, buildSitemap, buildRobots, build404, safeJson, defaultContent, fetchLiveContent } = await import(pathToFileURL(entry).href);

let content = { ...defaultContent, source: "default" };
if (supabaseUrl && supabaseKey) {
  try {
    content = await fetchLiveContent({
      fallback: defaultContent,
      env: { url: supabaseUrl, key: supabaseKey },
      signal: AbortSignal.timeout(10_000),
    });
    console.log(`✓ Content from Supabase: ${content.projects.length} projects, ${content.certificates.length} certificates, ${content.skills.length} skills`);
  } catch (err) {
    console.warn(`⚠ Supabase not reachable (${err?.message ?? err}) — prerendering the bundled default content instead.`);
  }
} else {
  console.log("ℹ Supabase not configured — prerendering the bundled default content.");
}

const seoEnv = {
  siteUrl,
  supabaseUrl: supabaseUrl || undefined,
  googleVerification: (env.VITE_GOOGLE_SITE_VERIFICATION || "").trim() || undefined,
  bingVerification: (env.VITE_BING_SITE_VERIFICATION || "").trim() || undefined,
};

const templatePath = path.join(distDir, "index.html");
const template = await fs.readFile(templatePath, "utf8");
for (const marker of ["<!--seo:start-->", "<!--seo:end-->", "<!--app-html-->", "<!--content-snapshot-->"]) {
  if (!template.includes(marker)) {
    console.error(`✗ ${path.relative(root, templatePath)} is missing the ${marker} placeholder.`);
    process.exit(1);
  }
}

const snapshot = `<script>window.__CONTENT__=${safeJson(content)}</script>`;
const pages = { en: path.join(distDir, "index.html"), id: path.join(distDir, "id", "index.html") };
for (const [lang, file] of Object.entries(pages)) {
  const { html, head } = render(content, lang, seoEnv);
  const start = template.indexOf("<!--seo:start-->");
  const end = template.indexOf("<!--seo:end-->") + "<!--seo:end-->".length;
  let out = `${template.slice(0, start)}${head}${template.slice(end)}`;
  // Function replacers: content may legally contain "$&"-style sequences.
  out = out.replace("<!--app-html-->", () => html);
  out = out.replace("<!--content-snapshot-->", () => snapshot);
  out = out.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, out);
  console.log(`✓ ${path.relative(root, file)} (${lang})`);
}

await fs.writeFile(path.join(distDir, "sitemap.xml"), buildSitemap(content, siteUrl));
await fs.writeFile(path.join(distDir, "robots.txt"), buildRobots(siteUrl));
await fs.writeFile(path.join(distDir, "404.html"), build404(content));
console.log(`✓ sitemap.xml, robots.txt, 404.html  (site: ${siteUrl})`);
