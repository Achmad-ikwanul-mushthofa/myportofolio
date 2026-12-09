# Achmad Ikwanul Mushthofa — 3D Room Portfolio

An interactive portfolio set in a 3D bedroom at night. Visitors walk in, switch on the lights, read the About page on the monitor, flip through certificates in the wall album, open the wardrobe to browse projects and pull skills off the bookshelf. The owner edits all content without code through an admin panel backed by Supabase (free tier). Both language versions are prerendered with full text and structured data, so the site can rank for the owner's name.

Production URL: `https://www.achmadikwanul.my.id` (change `VITE_SITE_URL` if the domain differs).

> Indonesian step-by-step guide for the site owner: [PANDUAN.md](PANDUAN.md)

## Features

- **3D room** (React Three Fiber):
  - monitor → About ("AchmadOS")
  - wall gallery → certificate album
  - wardrobe → projects
  - bookshelf → skills
  - gold photo frame on the nightstand → full-screen personal photo album
  - also: a light switch (`L`), twinkling fairy lights (`F`), a night-city window, subtle sound effects and an English/Indonesian toggle
- **Text version** of the whole site. Visitors open it with the "Text view" button, and it loads automatically when WebGL is unavailable. Search engines index this version.
- **No-code CMS** at `/admin/`:
  - edits projects, certificates, skills, the photo album and the profile
  - image upload, auto-compressed to WebP
  - ordering with ↑/↓ buttons, a draft/published toggle and a "featured" star
  - one-click SEO refresh
- **SEO**:
  - prerendered `/` (English) and `/id/` (Indonesian) with hreflang, canonical and Open Graph/Twitter cards
  - JSON-LD: `Person`, `WebSite`, `ProfilePage` and a project `ItemList`
  - `sitemap.xml`, `robots.txt` and a 404 page
- **Adapts to the device**: render quality drops automatically on slow GPUs, `prefers-reduced-motion` is respected and every interaction works from the keyboard.

## Tech stack

Vite 7 · React 19 · TypeScript · Tailwind CSS v4 · three.js / @react-three/fiber / drei / postprocessing · zustand · framer-motion · Supabase (Postgres, Auth, Storage) · Vercel.

## Getting started

```bash
npm install
cp .env.example .env    # optional: without Supabase the bundled default content is used
npm run dev
```

- **Site**: the URL Vite prints, for example `http://localhost:5173/`.
- **Admin**: `/admin/`. Without Supabase credentials, open `/admin/?demo=1` to try it with in-memory data (dev only).
- **Render quality**: append `?quality=low` or `?quality=high` to force it.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck → client build → SSR build → prerender `dist/index.html`, `dist/id/index.html`, `sitemap.xml`, `robots.txt` and `404.html` |
| `npm run preview` | Serve `dist/` locally |
| `npm run typecheck` | TypeScript only |
| `npm run assets` | Regenerate the favicons, `site.webmanifest` and `og-image.jpg` (needs Google Chrome installed). `npm run assets -- --og-photo room.png` uses a screenshot as the share-image background |

## Project structure

```
index.html              public page, with prerender placeholders (seo:start/end, app-html, content-snapshot)
admin/index.html        admin panel entry (/admin/)
src/
  room/                 3D scene: Scene, CameraRig, Lighting, Effects, Hotspots, layout.ts, palette.ts, furniture/*
  ui/                   HTML overlay and panels (monitor OS, album, projects, skills, contact), ClassicView = text version
  content/              content types, default-content.json, Supabase fetch and row mapping
  i18n/                 UI strings (en / id)
  seo/head.ts           <head>, JSON-LD, sitemap, robots and 404 builders
  admin/                admin panel (Supabase auth, CRUD, uploads)
  entry-server.tsx      SSR entry used by the prerender step
scripts/prerender.mjs   writes the prerendered pages after the build
scripts/generate-assets.mjs
supabase/schema.sql     tables, Row Level Security, storage bucket, seed data
supabase/album.sql      adds the photo album table to a database created before the album existed
vercel.json             build settings, caching and security headers
.github/workflows/keep-alive.yml
```

## How content flows

1. `src/content/default-content.json` is both the fallback and the seed; `schema.sql` inserts the same data.
2. At build time `scripts/prerender.mjs` fetches the published rows from Supabase, falling back to the default content after a 10-second timeout. It bakes them into the HTML as:
   - readable text
   - meta tags
   - JSON-LD
   - a `window.__CONTENT__` snapshot
3. In the browser the app starts from that snapshot, then fetches the live rows from Supabase. Admin edits therefore appear on the next page load without a redeploy.
4. Search engines and link previews read the prerendered HTML, which only changes on a new deploy. The admin's **Pengaturan → Perbarui SEO sekarang** button calls a Vercel Deploy Hook to rebuild it.

## Setup

### 1. Supabase (free)

1. Create a project at <https://supabase.com>.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql` and click **Run**. Re-running it is safe: it never overwrites rows you have edited.
   - A database set up before the photo album existed only needs `supabase/album.sql`, run the same way. Until then the site keeps showing the bundled album photos.
3. Create the admin account: **Authentication → Users → Add user → Create new user**. Enter an email and password and tick **Auto Confirm User**.
   - The email must be listed in the `admins` table.
   - The schema seeds `achmadihwan0404@gmail.com`; add other emails in **Table Editor → admins**.
4. Open **Authentication → URL Configuration** so that password-reset links work:
   - set **Site URL** to the production URL
   - add `https://<your-domain>/admin/` to **Redirect URLs**, plus `http://localhost:5173/admin/` for local work
5. Copy the **Project URL** and the **publishable key** (`sb_publishable_…`, or the legacy `anon` key) from the **Connect** dialog or **Settings → API Keys**. Never put the secret or `service_role` key anywhere in this project.

### 2. Environment variables

Set them in `.env` for local work, and in **Vercel → Project → Settings → Environment Variables** for production (both Production and Preview). They are read at build time, so redeploy after changing them.

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SITE_URL` | yes | Canonical domain, e.g. `https://www.achmadikwanul.my.id` (no trailing slash) |
| `VITE_SUPABASE_URL` | for the CMS | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | for the CMS | Publishable key, or the legacy anon key |
| `VITE_GOOGLE_SITE_VERIFICATION` | optional | The `content` value from Google Search Console's HTML-tag verification |
| `VITE_BING_SITE_VERIFICATION` | optional | The `content` value from Bing Webmaster Tools' meta-tag verification |

### 3. Vercel

1. Import the GitHub repository at <https://vercel.com/new>. `vercel.json` already sets the framework (Vite), the `npm run build` command and the `dist` output, so no build settings need changing.
2. Add the environment variables and deploy.
3. Attach the domain under **Settings → Domains**.

### 4. One-click SEO refresh

1. In **Vercel → Project → Settings → Git → Deploy Hooks**, create a hook for the production branch (for example `main`).
2. Copy its URL (`https://api.vercel.com/…`) and paste it into the admin under **Pengaturan**.

The URL is stored in `site_settings`, which only admins can read.

### 5. Keep the free database awake

Supabase pauses free projects after about a week without requests. `.github/workflows/keep-alive.yml` pings the API every three days.

1. Add two repository secrets under **GitHub → Settings → Secrets and variables → Actions**: `SUPABASE_URL` and `SUPABASE_ANON_KEY`, with the same values as above.
2. Test it from the **Actions** tab with **Run workflow**.

GitHub disables scheduled workflows in a public repository after 60 days without commits. If that happens, re-enable it from the Actions tab.

### 6. Search engines

1. **Google Search Console**: Add property → URL prefix → your domain. Choose **HTML tag**, put the `content` value in `VITE_GOOGLE_SITE_VERIFICATION`, redeploy, then click **Verify**.
2. Under **Sitemaps**, submit `sitemap.xml`. Then use **URL Inspection → Request indexing** for `/` and `/id/`.
3. **Bing Webmaster Tools** can import the property straight from Search Console.
4. Link the site from the GitHub, LinkedIn and Instagram profiles. The JSON-LD lists those profiles as `sameAs`, which helps Google connect them to the name.

## Customising the room

- **Positions and sizes** of furniture: `src/room/layout.ts`.
- **Colours**: `src/room/palette.ts`.
- **Furniture**: each piece is its own component in `src/room/furniture/`.
- **Capacity**: the room shows a limited number of items. Everything beyond these limits still appears in the panels and in the text version.
  - The wardrobe has 9 project slots, filling the eye-level shelf first.
  - The wall gallery shows up to 9 frames; when there are more certificates, the 9th becomes a "+N" frame.
  - The bookshelf shows the first 14 skills.
- **UI copy**: `src/i18n/strings.ts`.

## Security notes

- The browser only ever receives the publishable key.
- Row Level Security lets visitors read published rows only. Writes, drafts and settings require a signed-in user whose email is in `admins`.
- The `admins` table cannot be reached from the browser at all.
- `/admin/` is `noindex`, never cached and disallowed in `robots.txt`.
