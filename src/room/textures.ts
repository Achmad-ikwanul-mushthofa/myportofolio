/**
 * Procedural textures (drawn on 2D canvases — no image downloads) + a safe image-texture hook.
 * All generators are deterministic (seeded) and cached, so every screenshot looks the same.
 * Client-only module (imported by src/room/** which is lazy-loaded).
 */
import { useEffect, useState } from "react";
import * as THREE from "three";

// ─────────────────────────────────────────────────────────────────────────────
// helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

/** Shade a hex color by `amount` (−1…1): negative darkens, positive lightens. */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

const cache = new Map<string, THREE.Texture>();

export interface CanvasTextureOptions {
  repeat?: [number, number];
  /** Color textures must be sRGB (default). Use false for data maps (roughness/bump). */
  srgb?: boolean;
  anisotropy?: number;
}

/** Create (or reuse) a CanvasTexture drawn by `draw`. `key` must uniquely describe the drawing. */
export function canvasTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  { repeat, srgb = true, anisotropy = 8 }: CanvasTextureOptions = {},
): THREE.CanvasTexture {
  const cacheKey = `${key}|${width}x${height}|${repeat?.join(",") ?? ""}|${srgb}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit as THREE.CanvasTexture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  cache.set(cacheKey, tex);
  return tex;
}

// ─────────────────────────────────────────────────────────────────────────────
// wood
// ─────────────────────────────────────────────────────────────────────────────

function drawGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, rand: () => number, density = 1) {
  const lines = Math.floor((h / 3) * density);
  for (let i = 0; i < lines; i++) {
    const yy = y + rand() * h;
    const amp = 1 + rand() * 3;
    const freq = 0.004 + rand() * 0.01;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = shade(base, rand() < 0.5 ? -0.12 - rand() * 0.12 : 0.05 + rand() * 0.06);
    ctx.globalAlpha = 0.12 + rand() * 0.22;
    ctx.lineWidth = 0.6 + rand() * 1.4;
    ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += 6) {
      const yv = yy + Math.sin(xx * freq + phase) * amp + Math.sin(xx * freq * 3.1 + phase) * amp * 0.3;
      if (xx === x) ctx.moveTo(xx, yv);
      else ctx.lineTo(xx, yv);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * Wooden floor planks. One texture tile covers ~2 m × 2 m (8 rows of 25 cm planks);
 * set `repeat` to (floorWidth / 2, floorDepth / 2).
 */
export function floorTexture(base: string, repeat: [number, number] = [1, 1]) {
  return canvasTexture(`floor-${base}`, 1024, 1024, (ctx, w, h) => {
    const rand = rng(1337);
    const rows = 8;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rand() * 400;
      while (x < w) {
        const len = 380 + rand() * 520;
        const tone = shade(base, (rand() - 0.5) * 0.22);
        ctx.fillStyle = tone;
        ctx.fillRect(x, r * rowH, len, rowH);
        drawGrain(ctx, x, r * rowH, len, rowH, base, rand, 1.1);
        // plank end joint
        ctx.fillStyle = shade(base, -0.45);
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x + len - 1.5, r * rowH, 1.5, rowH);
        ctx.globalAlpha = 1;
        x += len;
      }
      // long seam between rows
      ctx.fillStyle = shade(base, -0.5);
      ctx.globalAlpha = 0.6;
      ctx.fillRect(0, r * rowH, w, 2);
      ctx.globalAlpha = 1;
    }
  }, { repeat });
}

/** Fine furniture wood grain (no planks). */
export function woodTexture(base: string, repeat: [number, number] = [1, 1], seed = 7) {
  return canvasTexture(`wood-${base}-${seed}`, 512, 512, (ctx, w, h) => {
    const rand = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    drawGrain(ctx, 0, 0, w, h, base, rand, 1.6);
  }, { repeat });
}

// ─────────────────────────────────────────────────────────────────────────────
// surfaces
// ─────────────────────────────────────────────────────────────────────────────

/** Very subtle mottled paint so walls don't look like flat CG planes. */
export function paintTexture(base: string, repeat: [number, number] = [1, 1], strength = 0.05) {
  return canvasTexture(`paint-${base}-${strength}`, 512, 512, (ctx, w, h) => {
    const rand = rng(42);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) {
      const r = 1 + rand() * 5;
      ctx.fillStyle = shade(base, (rand() - 0.5) * strength * 2);
      ctx.globalAlpha = 0.05 + rand() * 0.08;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

/** Woven fabric (bedding, chair, curtains, cushions). */
export function fabricTexture(base: string, repeat: [number, number] = [4, 4]) {
  return canvasTexture(`fabric-${base}`, 256, 256, (ctx, w, h) => {
    const rand = rng(99);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = shade(base, (rand() - 0.5) * 0.08);
      ctx.globalAlpha = 0.5;
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 2) {
      ctx.fillStyle = shade(base, (rand() - 0.5) * 0.08);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x, 0, 1, h);
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

/** Elegant rectangular rug: cream field, double border, central medallion. */
export function rugTexture(base: string, accent: string, accent2: string) {
  return canvasTexture(`rug-${base}-${accent}-${accent2}`, 1024, 720, (ctx, w, h) => {
    const rand = rng(5);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // wool speckle
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = shade(base, (rand() - 0.5) * 0.14);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.globalAlpha = 1;
    // borders
    const border = (inset: number, width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    };
    border(26, 14, accent2);
    border(52, 5, accent);
    border(70, 2, accent2);
    // diamond chain inside the border
    ctx.fillStyle = accent;
    const step = 46;
    for (let x = 100; x < w - 90; x += step) {
      for (const y of [86, h - 86]) {
        ctx.beginPath();
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x + 7, y);
        ctx.lineTo(x, y + 7);
        ctx.lineTo(x - 7, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    // field lattice
    ctx.save();
    ctx.beginPath();
    ctx.rect(110, 110, w - 220, h - 220);
    ctx.clip();
    ctx.strokeStyle = accent2;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 2;
    for (let d = -h; d < w + h; d += 64) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.moveTo(d, h);
      ctx.lineTo(d + h, 0);
      ctx.stroke();
    }
    ctx.restore();
    // medallion
    ctx.save();
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i % 2 ? accent : accent2;
      ctx.lineWidth = 6 - i * 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 150 - i * 34, 104 - i * 24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(30, 0);
    ctx.lineTo(0, 38);
    ctx.lineTo(-30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// text labels (book spines, box labels, nameplates)
// ─────────────────────────────────────────────────────────────────────────────

export const FONT_SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
export const FONT_SERIF = '"Instrument Serif", Georgia, serif';
export const FONT_MONO = '"JetBrains Mono", ui-monospace, Consolas, monospace';

/** Resolves once the web fonts used on canvases are available (or after a timeout). */
export function fontsReady(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  const loads = [
    document.fonts.load(`600 40px ${FONT_SANS}`),
    document.fonts.load(`400 40px ${FONT_SERIF}`),
    document.fonts.load(`italic 400 40px ${FONT_SERIF}`),
    document.fonts.load(`400 40px ${FONT_MONO}`),
  ];
  return Promise.race([
    Promise.all(loads).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 2500)),
  ]);
}

export interface LabelOptions {
  text: string;
  sub?: string;
  width?: number;
  height?: number;
  fg?: string;
  bg?: string | null;
  font?: string;
  /** px, relative to the canvas height when omitted */
  fontSize?: number;
  align?: CanvasTextAlign;
  /** Rotate text 90° (book spines). */
  vertical?: boolean;
  padding?: number;
}

/** Draw a text label onto a canvas texture (not cached — dispose it when done). */
export function makeLabelTexture({
  text,
  sub,
  width = 512,
  height = 128,
  fg = "#1c1e23",
  bg = null,
  font = FONT_SANS,
  fontSize,
  align = "center",
  vertical = false,
  padding = 16,
}: LabelOptions): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.save();
  let w = width;
  let h = height;
  if (vertical) {
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.translate(-height / 2, -width / 2);
    w = height;
    h = width;
  }
  const size = fontSize ?? Math.round(h * (sub ? 0.36 : 0.5));
  ctx.fillStyle = fg;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${size}px ${font}`;
  const x = align === "center" ? w / 2 : align === "right" || align === "end" ? w - padding : padding;
  // shrink to fit
  let s = size;
  while (s > 8 && ctx.measureText(text).width > w - padding * 2) {
    s -= 1;
    ctx.font = `600 ${s}px ${font}`;
  }
  ctx.fillText(text, x, sub ? h * 0.38 : h / 2);
  if (sub) {
    ctx.globalAlpha = 0.7;
    ctx.font = `500 ${Math.round(size * 0.58)}px ${font}`;
    ctx.fillText(sub, x, h * 0.72, w - padding * 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** React hook: label texture that is (re)drawn after web fonts load and disposed on change/unmount. */
export function useLabelTexture(options: LabelOptions): THREE.CanvasTexture | null {
  const key = JSON.stringify(options);
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let alive = true;
    let created: THREE.CanvasTexture | null = null;
    fontsReady().then(() => {
      if (!alive) return;
      created = makeLabelTexture(JSON.parse(key) as LabelOptions);
      setTex(created);
    });
    return () => {
      alive = false;
      created?.dispose();
    };
  }, [key]);
  return tex;
}

// ─────────────────────────────────────────────────────────────────────────────
// images (certificates, project screenshots, profile photo)
// ─────────────────────────────────────────────────────────────────────────────

const imageCache = new Map<string, Promise<THREE.Texture>>();
const loader = typeof window !== "undefined" ? new THREE.TextureLoader() : null;

function loadImageTexture(url: string): Promise<THREE.Texture> {
  let p = imageCache.get(url);
  if (!p) {
    p = new Promise<THREE.Texture>((resolve, reject) => {
      if (!loader) return reject(new Error("no loader"));
      loader.setCrossOrigin("anonymous");
      loader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          resolve(tex);
        },
        undefined,
        (err) => {
          imageCache.delete(url);
          reject(err);
        },
      );
    });
    imageCache.set(url, p);
  }
  return p;
}

/**
 * Non-suspending image texture loader. Returns null while loading or when the URL is empty/broken,
 * so a missing image never crashes the scene (render a placeholder instead).
 * Textures are shared and cached per URL — do not dispose them.
 */
export function useImageTexture(url: string | null | undefined): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    setTex(null);
    if (!url) return;
    const resolved = /^(https?:)?\/\/|^data:|^blob:/i.test(url) ? url : encodeURI(decodeURI(url));
    loadImageTexture(resolved)
      .then((t) => alive && setTex(t))
      .catch(() => alive && setTex(null));
    return () => {
      alive = false;
    };
  }, [url]);
  return tex;
}

/** Aspect ratio (width / height) of a loaded image texture, or `fallback`. */
export function textureAspect(tex: THREE.Texture | null, fallback = 1.41): number {
  const img = tex?.image as { width?: number; height?: number } | undefined;
  if (img?.width && img?.height) return img.width / img.height;
  return fallback;
}
