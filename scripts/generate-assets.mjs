#!/usr/bin/env node
/**
 * Generates the site's static brand assets into public/ (run locally, then commit the results):
 *   favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, site.webmanifest, og-image.jpg
 *
 * Usage:
 *   npm run assets                                  # design-only Open Graph image
 *   npm run assets -- --og-photo path/to/room.png   # use a screenshot of the 3D room as the OG background
 *
 * Needs Google Chrome (or Edge) installed; uses playwright-core + sharp from devDependencies.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const argv = process.argv.slice(2);
const ogPhoto = argv.includes("--og-photo") ? argv[argv.indexOf("--og-photo") + 1] : null;

const content = JSON.parse(await fs.readFile(path.join(root, "src/content/default-content.json"), "utf8"));
const p = content.profile;
const initial = p.name.trim().charAt(0).toUpperCase();
const INK = "#06080d";
const GOLD = "#e8b86d";
const CREAM = "#ece4d4";

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="15" fill="${INK}"/>
  <rect x="3.5" y="3.5" width="57" height="57" rx="12" fill="none" stroke="${GOLD}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="32" y="45.5" text-anchor="middle" font-family="'Instrument Serif', Georgia, 'Times New Roman', serif" font-size="40" fill="${GOLD}">${initial}</text>
</svg>
`;
await fs.writeFile(path.join(pub, "favicon.svg"), favicon);

const fontData = async (rel) => (await fs.readFile(path.join(root, "node_modules", rel))).toString("base64");
const serif = await fontData("@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2");
const serifItalic = await fontData("@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2");
const sans = await fontData("@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2");
const fontCss = `
@font-face{font-family:"Instrument Serif";src:url(data:font/woff2;base64,${serif}) format("woff2");font-style:normal}
@font-face{font-family:"Instrument Serif";src:url(data:font/woff2;base64,${serifItalic}) format("woff2");font-style:italic}
@font-face{font-family:"Jakarta";src:url(data:font/woff2;base64,${sans}) format("woff2");font-weight:200 800}
*{margin:0;box-sizing:border-box}`;

const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((x) => existsSync(x));
const browser = await chromium.launch(CHROME ? { headless: true, executablePath: CHROME } : { headless: true, channel: "chrome" });

const page = await browser.newPage({ deviceScaleFactor: 1 });

async function iconPng(size, file, { padded = false, opaque = false } = {}) {
  const inner = padded ? Math.round(size * 0.8) : size;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>${fontCss}html,body{width:${size}px;height:${size}px;background:${opaque || padded ? INK : "transparent"};display:flex;align-items:center;justify-content:center}</style>` +
      `<div style="width:${inner}px;height:${inner}px">${favicon.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</div>`,
  );
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ omitBackground: !(opaque || padded) });
  await sharp(buf).png({ compressionLevel: 9 }).toFile(path.join(pub, file));
}
await iconPng(32, "favicon-32.png");
await iconPng(180, "apple-touch-icon.png", { opaque: true });
await iconPng(192, "icon-192.png");
await iconPng(512, "icon-512.png", { padded: true });

let bg = "";
if (ogPhoto) {
  const photo = await sharp(path.resolve(ogPhoto)).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 92 }).toBuffer();
  bg = `data:image/jpeg;base64,${photo.toString("base64")}`;
}
const role = p.role.en;
const headline = p.headline.en;
const host = (process.env.VITE_SITE_URL || "https://www.achmadikwanul.my.id").replace(/^https?:\/\//, "").replace(/\/+$/, "");
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<style>${fontCss}
html,body{width:1200px;height:630px;background:${INK};color:${CREAM};font-family:Jakarta,sans-serif;overflow:hidden}
.bg{position:absolute;inset:0;background:${bg ? `url(${bg}) center/cover` : `radial-gradient(ellipse at 75% 30%,#1b2338 0%,${INK} 65%)`}}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,8,13,.94) 0%,rgba(6,8,13,.78) 38%,rgba(6,8,13,.15) 70%,rgba(6,8,13,0) 100%),linear-gradient(0deg,rgba(6,8,13,.55),rgba(6,8,13,0) 40%)}
.wrap{position:absolute;left:72px;top:0;bottom:0;width:620px;display:flex;flex-direction:column;justify-content:center}
.eyebrow{font-size:17px;letter-spacing:.22em;text-transform:uppercase;color:${GOLD};font-weight:600}
h1{font-family:"Instrument Serif",serif;font-weight:400;font-size:84px;line-height:.98;margin-top:20px}
.head{font-family:"Instrument Serif",serif;font-style:italic;font-size:36px;color:${GOLD};margin-top:22px}
.url{position:absolute;left:72px;bottom:52px;font-size:19px;color:rgba(236,228,212,.7);letter-spacing:.02em;display:flex;align-items:center;gap:12px}
.dot{width:9px;height:9px;border-radius:50%;background:${GOLD};box-shadow:0 0 14px 3px rgba(232,184,109,.7)}
.badge{position:absolute;right:56px;top:52px;border:1px solid rgba(232,184,109,.45);border-radius:999px;padding:10px 20px;font-size:16px;color:${CREAM};background:rgba(6,8,13,.55)}
</style>
<div class="bg"></div><div class="shade"></div>
<div class="wrap"><p class="eyebrow">${role}</p><h1>${p.name}</h1><p class="head">${headline}</p></div>
<div class="url"><span class="dot"></span>${host}</div>
<div class="badge">Interactive 3D portfolio</div>`);
await page.evaluate(() => document.fonts.ready);
const og = await page.screenshot({ type: "png" });
await sharp(og).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(pub, "og-image.jpg"));
await browser.close();

const manifest = {
  name: `${p.name} — Portfolio`,
  short_name: p.name.split(" ")[0],
  description: p.summary.en,
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: INK,
  theme_color: INK,
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
  ],
};
await fs.writeFile(path.join(pub, "site.webmanifest"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log("✓ favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, site.webmanifest, og-image.jpg");
