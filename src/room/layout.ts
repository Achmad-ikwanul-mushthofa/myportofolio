/**
 * Room layout — the single source of truth for where everything is in the 3D room.
 * Units are meters. Y is up. The room interior spans:
 *   x ∈ [-3.5, 3.5]   (left wall at x = -3.5, right wall at x = 3.5)
 *   z ∈ [-3.0, 3.0]   (BACK wall at z = -3.0, FRONT wall (with the door) at z = 3.0)
 *   y ∈ [ 0.0, 3.0]   (floor at 0, ceiling at 3)
 * The overview camera stands near the front wall looking toward the back wall (−z).
 * Walls are built OUTSIDE these interior bounds (thickness ROOM.wall).
 *
 * IMPORTANT: this file must not import three.js (the HTML overlay imports it too).
 */

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export const ROOM = {
  minX: -3.5,
  maxX: 3.5,
  minZ: -3.0,
  maxZ: 3.0,
  height: 3.0,
  wall: 0.16,
  /** Camera must stay inside these bounds (slightly inset from the walls). */
  cameraBounds: { minX: -3.25, maxX: 3.25, minY: 0.35, maxY: 2.85, minZ: -2.85, maxZ: 2.9 },
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Structure
// ─────────────────────────────────────────────────────────────────────────────

/** Door in the FRONT wall (z = 3.0). It swings inward (into the room) toward the right wall. */
export const DOOR = {
  centerX: 2.2,
  width: 0.96, // opening spans x ∈ [1.72, 2.68]
  height: 2.12,
  /** Hinge on the +x side of the opening. Pivot point of the door leaf. */
  pivot: [2.66, 0, 3.08] as Vec3,
  /** Leaf rotation (around Y) when fully open; negative = swings into the room (−z), toward +x. */
  openAngle: -1.85,
  thickness: 0.045,
  /** Nameplate on the OUTSIDE face of the door. */
  nameplateY: 1.55,
} as const;

/** Dim hallway outside the door, seen only during the intro. */
export const HALLWAY = {
  floor: { minX: -0.5, maxX: 4.8, minZ: 3.16, maxZ: 10 },
  sconce: [1.38, 2.02, 3.2] as Vec3,
} as const;

/** Window in the LEFT wall (x = −3.5). size = [width along z, height along y]. */
export const WINDOW = {
  center: [-3.5, 1.72, 0.55] as Vec3,
  size: [1.7, 1.45] as Vec2,
  /** Curtain panels hang on both sides of the window (z ranges). */
  curtainLeftZ: [-0.72, -0.24] as Vec2,
  curtainRightZ: [1.34, 1.82] as Vec2,
} as const;

/** Ceiling pendant (the "main light" toggled by the switch). */
export const CEILING_LIGHT = {
  anchor: [-0.2, 3.0, -0.6] as Vec3,
  drop: 0.3, // cable length; the globe hangs at y ≈ 2.56 (kept high so it does not cover the neon sign)
} as const;

/** Light switch plate on the BACK wall between the desk and the wardrobe, facing +z. */
export const LIGHT_SWITCH = {
  position: [1.31, 1.22, -2.99] as Vec3,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Furniture — back wall, left → right: bed (+ gallery above), nightstand, desk, switch, wardrobe
// size = [x width, y height, z depth] unless noted.
// ─────────────────────────────────────────────────────────────────────────────

/** Bed in the back-left corner: headboard against the back wall. size = [width x, mattress-top height, length z]. */
export const BED = {
  center: [-2.57, 0, -1.905] as Vec3, // footprint x ∈ [-3.42, -1.72], z ∈ [-2.98, -0.83]
  size: [1.7, 0.58, 2.15] as Vec3,
  headboardHeight: 1.15,
} as const;

export const NIGHTSTAND = {
  center: [-1.38, 0, -2.74] as Vec3,
  size: [0.48, 0.5, 0.42] as Vec3,
  /** Bedside lamp stands on the nightstand top. */
  lamp: [-1.4, 0.5, -2.78] as Vec3,
} as const;

/**
 * "Album on the wall": a gallery of framed certificates on the BACK wall above the bed.
 * Frames are laid out inside maxSize (width x, height y), centered on `center`, facing +z.
 */
export const GALLERY = {
  center: [-2.45, 1.95, -2.985] as Vec3,
  maxSize: [2.0, 0.95] as Vec2,
  /** Brass picture light above the gallery (glows when the album is focused or lights are off). */
  pictureLight: [-2.45, 2.55, -2.95] as Vec3,
} as const;

/** Desk against the back wall. Top surface at y = 0.76. Footprint x ∈ [-0.8, 1.0], z ∈ [-2.99, -2.21]. */
export const DESK = {
  center: [0.1, 0, -2.6] as Vec3,
  size: [1.8, 0.76, 0.78] as Vec3,
  topY: 0.76,
} as const;

/** Monitor on the desk; the screen faces +z. */
export const MONITOR = {
  screenCenter: [0.1, 1.17, -2.73] as Vec3,
  screenSize: [0.98, 0.56] as Vec2,
  standBase: [0.1, 0.76, -2.8] as Vec3,
} as const;

/** Small items on the desk top (y = DESK.topY). */
export const DESK_ITEMS = {
  keyboard: [0.1, 0.76, -2.4] as Vec3,
  mouse: [0.56, 0.76, -2.4] as Vec3,
  mug: [-0.5, 0.76, -2.42] as Vec3,
  phone: [0.8, 0.76, -2.37] as Vec3,
  deskLamp: [0.86, 0.76, -2.82] as Vec3,
  plant: [-0.66, 0.76, -2.8] as Vec3,
  photoFrame: [-0.36, 0.76, -2.84] as Vec3,
} as const;

/** Desk chair; its seat faces −z (toward the desk), backrest on the +z side. Keep the backrest top ≤ 1.0 m. */
export const CHAIR = {
  position: [0.15, 0, -1.72] as Vec3,
  rotationY: 0.12,
} as const;

/** Floating bookshelf above the desk holding one "book" per skill; neon sign above it. */
export const SHELF = {
  center: [0.1, 1.84, -2.87] as Vec3,
  size: [1.5, 0.035, 0.25] as Vec3,
  neon: [0.1, 2.42, -2.975] as Vec3,
} as const;

/**
 * Wardrobe ("lemari") against the BACK wall on the right. Doors face +z.
 * Footprint x ∈ [1.62, 3.22], z ∈ [-2.99, -2.39]; height 2.28.
 * Left door hinges at x = 1.64 and opens with rotation leftDoorOpen (≈ −109°),
 * right door hinges at x = 3.20 and opens with rightDoorOpen (≈ +100°, limited so it clears the right wall).
 */
export const WARDROBE = {
  center: [2.42, 0, -2.69] as Vec3,
  size: [1.6, 2.28, 0.6] as Vec3,
  frontZ: -2.39,
  leftHingeX: 1.64,
  rightHingeX: 3.2,
  doorWidth: 0.78,
  leftDoorOpen: -1.9,
  rightDoorOpen: 1.75,
  /** Interior shelf top surfaces (y). Compartment below 0.62 holds decorative baskets. */
  shelvesY: [0.62, 1.12, 1.62] as const,
  /** Project box size [x, y, z]. */
  boxSize: [0.42, 0.34, 0.4] as Vec3,
} as const;

/**
 * Slots for project boxes inside the wardrobe, in display priority order
 * (middle shelf first — eye level — then the upper shelf, then the lower shelf).
 * Each value is the CENTER of the bottom face of the box (it sits on the shelf).
 */
export const PROJECT_SLOTS: Vec3[] = [1.12, 1.62, 0.62].flatMap((y) =>
  [1.9, 2.42, 2.94].map((x) => [x, y, -2.68] as Vec3),
);

// Left wall / reading corner, right wall decor, floor
export const ARMCHAIR = { position: [-2.75, 0, 1.75] as Vec3, rotationY: 2.2 } as const;
export const FLOOR_LAMP = { position: [-3.15, 0, 2.5] as Vec3 } as const;
export const PLANT_LEFT = { position: [-3.05, 0, -0.5] as Vec3 } as const;
export const PLANT_RIGHT = { position: [3.05, 0, 0.35] as Vec3 } as const;
/** Guitar leaning against the right wall (clear of the open wardrobe door). */
export const GUITAR = { position: [3.27, 0, -0.75] as Vec3 } as const;
/** Framed art poster on the right wall, facing −x. size = [width along z, height y]. */
export const POSTER = { center: [3.49, 1.7, 1.25] as Vec3, size: [1.0, 0.7] as Vec2 } as const;
/** Wall clock on the right wall showing the visitor's local time, facing −x. */
export const WALL_CLOCK = { center: [3.49, 2.25, -0.75] as Vec3, radius: 0.2 } as const;
/** Rug on the floor. size = [x, z]. */
export const RUG = { center: [-0.25, 0.006, -0.6] as Vec3, size: [3.0, 2.1] as Vec2 } as const;

// ─────────────────────────────────────────────────────────────────────────────
// Fairy lights ("lampu kelap-kelip") — strands hung along the top of the walls.
// Each strand passes through `points`; every segment between consecutive points sags by `sag` meters.
// ─────────────────────────────────────────────────────────────────────────────
export interface FairyStrand {
  points: Vec3[];
  sag: number;
}

export const FAIRY_STRANDS: FairyStrand[] = [
  // Back wall, from the left corner across the gallery and desk (stops before the wardrobe).
  {
    points: [
      [-3.46, 2.82, -2.95],
      [-2.3, 2.84, -2.95],
      [-1.1, 2.82, -2.95],
      [0.15, 2.84, -2.95],
      [1.35, 2.82, -2.95],
    ],
    sag: 0.2,
  },
  // Left wall, from the back corner to the front corner.
  {
    points: [
      [-3.46, 2.82, -2.95],
      [-3.46, 2.84, -1.6],
      [-3.46, 2.82, -0.2],
      [-3.46, 2.84, 1.3],
      [-3.46, 2.82, 2.9],
    ],
    sag: 0.22,
  },
  // Above the wardrobe.
  {
    points: [
      [1.5, 2.8, -2.95],
      [3.46, 2.82, -2.95],
    ],
    sag: 0.12,
  },
];
/** Approximate spacing between bulbs along a strand (m). */
export const FAIRY_BULB_SPACING = 0.12;

// ─────────────────────────────────────────────────────────────────────────────
// Camera
// ─────────────────────────────────────────────────────────────────────────────

/** Intro: standing in the hallway, facing the closed door. */
export const INTRO_POSE = {
  position: [2.2, 1.62, 7.2] as Vec3,
  target: [2.2, 1.28, 3.0] as Vec3,
  fov: 45,
} as const;

/** Overview inside the room. FOV adapts so ±minHalfHFovDeg is visible horizontally (clamped). */
export const OVERVIEW_POSE = {
  position: [0.1, 1.85, 2.7] as Vec3,
  target: [-0.1, 1.1, -1.5] as Vec3,
  /** Used when the viewport is portrait (aspect < 1). */
  portraitPosition: [0.15, 1.95, 2.85] as Vec3,
  portraitTarget: [-0.15, 1.1, -1.5] as Vec3,
  minHalfHFovDeg: 35,
  minFov: 50,
  maxFov: 72,
  /** Allowed look-around (drag) offsets in radians around the base orientation. */
  yawRange: 0.55,
  pitchRange: 0.14,
} as const;

/** Camera path for the walk-in (Catmull-Rom through these points), plus where to look along the way. */
export const ENTER_PATH = {
  positions: [
    [2.2, 1.62, 7.2],
    [2.2, 1.64, 4.4],
    [2.2, 1.72, 3.15],
    [1.3, 1.82, 2.6],
    [0.1, 1.85, 2.7],
  ] as Vec3[],
  targets: [
    [2.2, 1.28, 3.0],
    [2.2, 1.25, 1.0],
    [0.6, 1.15, -1.5],
    [-0.1, 1.1, -1.5],
  ] as Vec3[],
  /** Seconds. The door starts opening at t = 0 and is fully open by `doorDuration`. */
  duration: 3.6,
  doorDuration: 1.4,
  /** Camera waits this long (s) for the door before walking. */
  walkDelay: 0.55,
} as const;

/**
 * Focus poses: the camera looks at `target` from direction `dir` (target → camera, not normalized),
 * at the distance that fits a `fit` = [width, height] box in view (computed per viewport aspect,
 * clamped to ROOM.cameraBounds; when clamped the FOV widens instead).
 */
export interface FocusPose {
  target: Vec3;
  dir: Vec3;
  fit: Vec2;
  fov?: number;
}

export const FOCUS_POSES: Record<"monitor" | "album" | "wardrobe" | "bookshelf" | "desk" | "window", FocusPose> = {
  monitor: { target: [0.1, 1.17, -2.73], dir: [0, 0.12, 1], fit: [1.12, 0.68] },
  album: { target: [-2.45, 1.95, -2.98], dir: [0.18, -0.04, 1], fit: [2.25, 1.2] },
  wardrobe: { target: [2.42, 1.2, -2.39], dir: [-0.2, 0.1, 1], fit: [2.4, 2.45] },
  bookshelf: { target: [0.1, 2.0, -2.87], dir: [0, -0.18, 1], fit: [1.75, 0.85] },
  desk: { target: [0.45, 0.82, -2.45], dir: [0.1, 0.95, 0.7], fit: [1.5, 0.9] },
  window: { target: [-3.5, 1.72, 0.55], dir: [1, -0.04, 0.18], fit: [2.3, 1.9] },
};

/** Default vertical FOV for focus poses. */
export const FOCUS_FOV = 50;

// ─────────────────────────────────────────────────────────────────────────────
// Hotspots (accessible HTML buttons anchored in 3D). Primary ones are always visible in the room.
// ─────────────────────────────────────────────────────────────────────────────
export type HotspotId =
  | "monitor"
  | "album"
  | "wardrobe"
  | "switch"
  | "fairy"
  | "bookshelf"
  | "phone"
  | "deskLamp"
  | "bedsideLamp"
  | "window";

export const HOTSPOTS: Record<HotspotId, { position: Vec3; primary: boolean }> = {
  monitor: { position: [0.1, 1.5, -2.7], primary: true },
  album: { position: [-2.45, 2.5, -2.95], primary: true },
  wardrobe: { position: [2.42, 2.4, -2.37], primary: true },
  switch: { position: [1.31, 1.36, -2.96], primary: true },
  fairy: { position: [-0.6, 2.66, -2.92], primary: true },
  bookshelf: { position: [0.62, 2.12, -2.84], primary: false },
  phone: { position: [0.8, 0.86, -2.37], primary: false },
  deskLamp: { position: [0.86, 1.32, -2.82], primary: false },
  bedsideLamp: { position: [-1.4, 1.0, -2.78], primary: false },
  window: { position: [-3.45, 2.35, 0.55], primary: false },
};
