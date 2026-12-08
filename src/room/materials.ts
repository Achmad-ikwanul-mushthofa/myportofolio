/**
 * Shared materials for the room (created lazily once, reused by every mesh — fewer shader programs,
 * less memory). Client-only (the room chunk is lazy-loaded).
 */
import * as THREE from "three";
import { palette } from "./palette";
import { fabricTexture, paintTexture, woodTexture } from "./textures";

const cache = new Map<string, THREE.Material>();

function memo<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined;
  if (!m) {
    m = make();
    cache.set(key, m);
  }
  return m;
}

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

export const mat = {
  // woods
  walnut: () => memo("walnut", () => std({ map: woodTexture(palette.walnut, [1, 1], 11), roughness: 0.62 })),
  walnutTop: () => memo("walnutTop", () => std({ map: woodTexture(palette.walnut, [1, 1], 23), roughness: 0.34 })),
  walnutDark: () => memo("walnutDark", () => std({ map: woodTexture(palette.walnutDark, [1, 1], 5), roughness: 0.5 })),
  oak: () => memo("oak", () => std({ map: woodTexture(palette.oak, [1, 1], 17), roughness: 0.55 })),
  interior: () => memo("interior", () => std({ map: woodTexture(palette.wardrobeInterior, [1, 1], 31), roughness: 0.68 })),
  // paints & plaster
  creamPaint: () => memo("creamPaint", () => std({ map: paintTexture(palette.creamPaint, [1, 1], 0.025), roughness: 0.5 })),
  trim: () => memo("trim", () => std({ color: palette.trim, roughness: 0.48 })),
  // metals
  brass: () => memo("brass", () => std({ color: palette.brass, metalness: 0.92, roughness: 0.3 })),
  blackMetal: () => memo("blackMetal", () => std({ color: palette.blackMetal, metalness: 0.55, roughness: 0.42 })),
  chrome: () => memo("chrome", () => std({ color: palette.chrome, metalness: 1, roughness: 0.18 })),
  plastic: () => memo("plastic", () => std({ color: palette.plastic, roughness: 0.5 })),
  // ceramics & paper
  ceramic: () => memo("ceramic", () => std({ color: palette.ceramic, roughness: 0.3 })),
  paper: () => memo("paper", () => std({ color: palette.paper, roughness: 0.85 })),
  // textiles
  linen: () => memo("linen", () => std({ map: fabricTexture(palette.linen, [8, 8]), roughness: 0.95 })),
  cream: () => memo("creamFabric", () => std({ map: fabricTexture(palette.cream, [6, 6]), roughness: 0.96 })),
  mustard: () => memo("mustard", () => std({ map: fabricTexture(palette.mustard, [8, 8]), roughness: 0.97 })),
  sage: () => memo("sage", () => std({ map: fabricTexture(palette.sage, [6, 6]), roughness: 0.96 })),
  terracotta: () => memo("terracottaFabric", () => std({ map: fabricTexture(palette.terracotta, [6, 6]), roughness: 0.96 })),
  navy: () => memo("navy", () => std({ map: fabricTexture(palette.navyFabric, [6, 6]), roughness: 0.92 })),
  charcoal: () => memo("charcoal", () => std({ map: fabricTexture(palette.charcoal, [6, 6]), roughness: 0.95 })),
  // plants
  leaf: () => memo("leaf", () => std({ color: palette.leaf, roughness: 0.6, side: THREE.DoubleSide })),
  leafDark: () => memo("leafDark", () => std({ color: palette.leafDark, roughness: 0.65, side: THREE.DoubleSide })),
  potTerracotta: () => memo("potTerracotta", () => std({ color: palette.potTerracotta, roughness: 0.8 })),
  potCream: () => memo("potCream", () => std({ color: palette.potCream, roughness: 0.55 })),
  soil: () => memo("soil", () => std({ color: "#2b2019", roughness: 1 })),
  dark: () => memo("dark", () => std({ color: "#0d0f14", roughness: 0.4 })),
};

/** A glowing (bloom) material for bulbs/LEDs; `intensity` > 1 makes it bloom. */
export function glowMaterial(color: string, intensity: number): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false });
  return m;
}
