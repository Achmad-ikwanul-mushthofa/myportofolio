/** Browser capability helpers (all SSR-safe). */

export type Quality = "high" | "medium" | "low";

let webglCache: boolean | null = null;

export function hasWebGL(): boolean {
  if (typeof window === "undefined") return false;
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    webglCache = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isTouchDevice(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

/** Rough starting quality tier; PerformanceMonitor in the scene refines it at runtime. */
export function detectQuality(): Quality {
  if (typeof window === "undefined") return "medium";
  const nav = window.navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 8;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (cores <= 2 || memory <= 2) return "low";
  if (isTouchDevice() || small || cores <= 4 || memory <= 4) return "medium";
  return "high";
}

/** True when the page was opened with ?qa=1 (automated screenshots) — exposes the store, skips waits. */
export function isQaMode(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("qa");
}
