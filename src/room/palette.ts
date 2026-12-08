/**
 * Room color palette — "cozy night bedroom": deep slate-blue walls, warm oak and walnut,
 * cream textiles, brass accents, warm fairy-light glow against cool moonlight.
 * Use these constants instead of ad-hoc hex values so the scene stays coherent.
 */
export const palette = {
  // structure
  wall: "#334055",
  wallLower: "#2a3446", // wainscot / lower wall panel
  trim: "#e6dccb", // baseboards, window frame, door frame, crown molding
  ceiling: "#3b4558",
  floor: "#8b6545", // warm oak planks
  floorDark: "#6a4b33",
  hallwayFloor: "#3a2f28",
  hallwayWall: "#1d2230",

  // wood furniture
  walnut: "#6b4630",
  walnutDark: "#4a2f20",
  oak: "#b48a5f",
  creamPaint: "#e9e2d6", // wardrobe exterior
  wardrobeInterior: "#5a3a28",

  // textiles
  linen: "#e8e1d5", // duvet / sheets
  cream: "#f1e8d8",
  mustard: "#c9973d", // throw blanket
  sage: "#8aa187",
  terracotta: "#b8674b",
  rose: "#c99a8f",
  navyFabric: "#2c3a55",
  charcoal: "#2a2d35",
  curtain: "#b9a58c",
  rugBase: "#e3d8c6",
  rugAccent: "#9a4f3a",
  rugAccent2: "#2f3d58",

  // metal & misc
  brass: "#c9a35a",
  blackMetal: "#1c1e23",
  chrome: "#c7ccd4",
  plastic: "#16181d",
  paper: "#f4efe6",
  ceramic: "#ece6dc",

  // greenery
  leaf: "#4d7a4a",
  leafDark: "#355c38",
  leafLight: "#6f9b5c",
  potTerracotta: "#b8674b",
  potCream: "#ddd3c4",

  // light colors (use as emissive / light colors)
  fairyWarm: "#ffcc80",
  fairyColors: ["#ff6b6b", "#ffd166", "#06d6a0", "#4cc9f0", "#b388ff", "#ff9f1c"],
  lampWarm: "#ffd29a",
  ceilingWarm: "#fff0d9",
  moon: "#9fb6ff",
  moonDisc: "#f3f6ff",
  screenGlow: "#8fb8ff",
  neon: "#ffb46b",
  sconce: "#ffc58a",

  // night & ambient
  background: "#06080d",
  nightSky: "#0b1430",
  nightSkyHorizon: "#24365e",
  ambientNight: "#1c2742",
  ambientDay: "#fff3e2",
} as const;

export type PaletteKey = keyof typeof palette;
