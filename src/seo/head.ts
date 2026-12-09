/**
 * SEO builders used at build time by scripts/prerender.mjs (through the SSR bundle of src/entry-server.tsx).
 * Everything here is derived from the site content, so updating a project or certificate in the admin panel
 * and redeploying refreshes titles, descriptions, structured data and the sitemap automatically.
 */
import { absoluteUrl, loc } from "../content/localize";
import type { Lang, SiteContent } from "../content/types";
import { LANG_PATH } from "../i18n/LanguageProvider";

export interface SeoEnv {
  siteUrl: string;
  supabaseUrl?: string;
  googleVerification?: string;
  bingVerification?: string;
}

const OG_LOCALE: Record<Lang, string> = { en: "en_US", id: "id_ID" };
const OG_IMAGE = { path: "/og-image.jpg", width: 1200, height: 630 };

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** JSON for a <script> tag: escapes "<" so "</script>" in content can never close the tag. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,.;:\s]+$/, "")}…`;
}

function base(siteUrl: string) {
  return siteUrl.replace(/\/+$/, "");
}

export function pageUrl(siteUrl: string, lang: Lang) {
  return `${base(siteUrl)}${LANG_PATH[lang]}`;
}

export function pageTitle(content: SiteContent, lang: Lang) {
  const role = loc(content.profile.role, lang);
  return `${content.profile.name} — ${role} | ${lang === "id" ? "Portofolio" : "Portfolio"}`;
}

export function pageDescription(content: SiteContent, lang: Lang) {
  const p = content.profile;
  const summary = loc(p.summary, lang);
  const tail = lang === "id" ? "Jelajahi portofolio 3D interaktifnya." : "Explore the interactive 3D portfolio.";
  return clip(`${summary} ${tail}`);
}

function structuredData(content: SiteContent, lang: Lang, siteUrl: string) {
  const p = content.profile;
  const root = base(siteUrl);
  const url = pageUrl(siteUrl, lang);
  const personId = `${root}/#person`;
  const websiteId = `${root}/#website`;
  const [city, country] = p.location.split(",").map((s) => s.trim());
  const education = loc(p.education, "en");
  const school = education.includes("·") ? education.split("·").pop()!.trim() : education;
  const sameAs = [p.github, p.linkedin, p.instagram].filter(Boolean);
  const photos = [p.photoUrl, p.photoAltUrl].filter(Boolean).map((u) => absoluteUrl(u, root));

  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": personId,
    name: p.name,
    alternateName: p.alternateNames.filter((n) => n && n !== p.name),
    jobTitle: loc(p.role, lang),
    description: loc(p.summary, lang),
    url: `${root}/`,
    image: photos.length > 1 ? photos : photos[0],
    email: p.email ? `mailto:${p.email}` : undefined,
    address: city ? { "@type": "PostalAddress", addressLocality: city, addressCountry: country || undefined } : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    knowsAbout: content.skills.map((s) => s.name),
    alumniOf: school ? { "@type": "CollegeOrUniversity", name: school } : undefined,
    hasCredential: content.certificates.map((c) => ({
      "@type": "EducationalOccupationalCredential",
      name: loc(c.title, lang),
      credentialCategory: "certificate",
      recognizedBy: { "@type": "Organization", name: c.issuer },
      dateCreated: c.year || undefined,
      url: c.credentialUrl || undefined,
      image: c.image ? absoluteUrl(c.image, root) : undefined,
    })),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${root}/`,
        name: `${p.name} — Portfolio`,
        alternateName: p.alternateNames,
        inLanguage: ["en", "id"],
        author: { "@id": personId },
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": `${url}#profilepage`,
        url,
        name: pageTitle(content, lang),
        description: pageDescription(content, lang),
        inLanguage: lang,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
        about: { "@id": personId },
        dateModified: content.updatedAt,
        primaryImageOfPage: { "@type": "ImageObject", url: `${root}${OG_IMAGE.path}`, width: OG_IMAGE.width, height: OG_IMAGE.height },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#projects`,
        name: lang === "id" ? `Proyek oleh ${p.name}` : `Projects by ${p.name}`,
        itemListElement: content.projects.map((pr, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "CreativeWork",
            name: loc(pr.title, lang),
            description: loc(pr.description, lang),
            genre: loc(pr.category, lang),
            url: pr.liveUrl || pr.githubUrl || `${url}#projects`,
            image: pr.image ? absoluteUrl(pr.image, root) : undefined,
            keywords: pr.tech.join(", "),
            dateCreated: pr.year || undefined,
            creator: { "@id": personId },
          },
        })),
      },
    ],
  };
}

/** Everything that goes between <!--seo:start--> and <!--seo:end--> in index.html. */
export function buildHead(content: SiteContent, lang: Lang, env: SeoEnv): string {
  const p = content.profile;
  const root = base(env.siteUrl);
  const url = pageUrl(env.siteUrl, lang);
  const title = pageTitle(content, lang);
  const description = pageDescription(content, lang);
  const image = `${root}${OG_IMAGE.path}`;
  const other: Lang = lang === "en" ? "id" : "en";
  const [first, ...rest] = p.name.split(" ");
  const keywords = [p.name, ...p.alternateNames, loc(p.role, "en"), loc(p.role, "id"), "portfolio", "portofolio", ...content.skills.slice(0, 10).map((s) => s.name)];
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="keywords" content="${esc([...new Set(keywords.filter(Boolean))].join(", "))}" />`,
    `<meta name="author" content="${esc(p.name)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<link rel="alternate" hreflang="en" href="${esc(pageUrl(env.siteUrl, "en"))}" />`,
    `<link rel="alternate" hreflang="id" href="${esc(pageUrl(env.siteUrl, "id"))}" />`,
    `<link rel="alternate" hreflang="x-default" href="${esc(pageUrl(env.siteUrl, "en"))}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:site_name" content="${esc(`${p.name} — Portfolio`)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${esc(`${p.name} — ${loc(p.role, lang)}`)}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
    `<meta property="og:locale:alternate" content="${OG_LOCALE[other]}" />`,
    `<meta property="profile:first_name" content="${esc(first)}" />`,
    rest.length ? `<meta property="profile:last_name" content="${esc(rest.join(" "))}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    env.googleVerification ? `<meta name="google-site-verification" content="${esc(env.googleVerification)}" />` : "",
    env.bingVerification ? `<meta name="msvalidate.01" content="${esc(env.bingVerification)}" />` : "",
    env.supabaseUrl ? `<link rel="preconnect" href="${esc(env.supabaseUrl)}" crossorigin />` : "",
    `<script type="application/ld+json">${safeJson(structuredData(content, lang, env.siteUrl))}</script>`,
  ];
  return tags.filter(Boolean).join("\n    ");
}

export function buildSitemap(content: SiteContent, siteUrl: string): string {
  const root = base(siteUrl);
  const lastmod = (content.updatedAt || new Date().toISOString()).slice(0, 10);
  const images = [
    content.profile.photoUrl ? { loc: absoluteUrl(content.profile.photoUrl, root), title: content.profile.name } : null,
    content.profile.photoAltUrl ? { loc: absoluteUrl(content.profile.photoAltUrl, root), title: content.profile.name } : null,
    ...content.projects.filter((p) => p.image).map((p) => ({ loc: absoluteUrl(p.image, root), title: loc(p.title, "en") })),
    ...content.certificates.filter((c) => c.image).map((c) => ({ loc: absoluteUrl(c.image, root), title: loc(c.title, "en") })),
  ].filter((x): x is { loc: string; title: string } => !!x);
  const xmlEsc = (s: string) => esc(s).replace(/'/g, "&apos;");
  const entry = (lang: Lang) => `  <url>
    <loc>${xmlEsc(pageUrl(siteUrl, lang))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${lang === "en" ? "1.0" : "0.9"}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${xmlEsc(pageUrl(siteUrl, "en"))}" />
    <xhtml:link rel="alternate" hreflang="id" href="${xmlEsc(pageUrl(siteUrl, "id"))}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(pageUrl(siteUrl, "en"))}" />
${images.map((im) => `    <image:image><image:loc>${xmlEsc(encodeURI(decodeURI(im.loc)))}</image:loc></image:image>`).join("\n")}
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entry("en")}
${entry("id")}
</urlset>
`;
}

export function buildRobots(siteUrl: string): string {
  return `User-agent: *
Allow: /
Disallow: /admin/

Sitemap: ${base(siteUrl)}/sitemap.xml
`;
}

export function build404(content: SiteContent): string {
  const name = esc(content.profile.name);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>404 — ${name}</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <style>
      html,body{margin:0;height:100%;background:#06080d;color:#ece4d4;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
      main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;
        background:radial-gradient(ellipse at 50% 35%,#121826 0%,#06080d 70%)}
      .n{font-family:Georgia,serif;font-size:96px;line-height:1;color:#e8b86d}
      p{margin:0;color:#a8a194;max-width:420px;line-height:1.6}
      a{margin-top:10px;display:inline-block;padding:11px 22px;border-radius:999px;background:#e8b86d;color:#06080d;font-weight:600;text-decoration:none}
    </style>
  </head>
  <body>
    <main>
      <div class="n">404</div>
      <p>This room doesn't exist. · Ruangan ini tidak ada.</p>
      <a href="/">Back to ${name}'s room</a>
    </main>
  </body>
</html>
`;
}
