/**
 * Global state of the 3D room experience (zustand).
 * The 3D scene (src/room/**) and the HTML overlay (src/ui/**) communicate ONLY through this store.
 * SSR-safe: no window access at import time except guarded initializers.
 */
import { create } from "zustand";
import { playSound, setSoundEnabled } from "../lib/sound";
import { detectQuality, prefersReducedMotion, type Quality } from "../lib/env";

export type { Quality };

/** loading → (scene ready) → intro (outside the door) → entering (door opens, camera walks in) → room */
export type Phase = "loading" | "intro" | "entering" | "room";

/** Camera focus targets; poses are defined in src/room/layout.ts (FOCUS_POSES). */
export type FocusId = "overview" | "monitor" | "album" | "wardrobe" | "bookshelf" | "desk" | "window";

/** HTML panels rendered by the overlay. */
export type PanelId = "os" | "album" | "projects" | "skills" | "contact" | "photos";

/** Apps inside the monitor's "AchmadOS" panel. */
export type OsApp = "about" | "skills" | "contact";

export type FairyMode = "off" | "warm" | "twinkle" | "party";
export const FAIRY_MODES: readonly FairyMode[] = ["warm", "twinkle", "party", "off"];

export type BaseInteractable =
  | "monitor"
  | "album"
  | "wardrobe"
  | "switch"
  | "fairy"
  | "bookshelf"
  | "phone"
  | "deskLamp"
  | "bedsideLamp"
  | "window"
  | "photo"
  | "photo2"
  | "door"
  | "clock";

/** Hover/click ids. Individual certificate frames and project boxes use `cert:<id>` / `project:<id>`. */
export type InteractableId = BaseInteractable | `cert:${string}` | `project:${string}`;

/** Monitor screen rectangle in CSS pixels (projected from 3D by the camera rig). */
export interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Screen space covered by an open HTML panel, so the camera can frame the object in the free area. */
export interface ViewInset {
  right: number;
  bottom: number;
}

export const PANEL_FOR_FOCUS: Record<FocusId, PanelId | null> = {
  overview: null,
  monitor: "os",
  album: "album",
  wardrobe: "projects",
  bookshelf: "skills",
  desk: "contact",
  window: null,
};

export interface RoomState {
  // ── flow ──────────────────────────────────────────────
  phase: Phase;
  /** 0–100 asset loading progress (for the loading screen). */
  progress: number;
  /** Visitor already walked in during this browser session → skip the door intro. */
  introSeen: boolean;
  /** Show the 2D text version instead of the 3D room. */
  classic: boolean;

  // ── camera & panels ───────────────────────────────────
  focus: FocusId;
  panel: PanelId | null;
  osApp: OsApp;
  /** True once the camera has reached the pose for `focus` (UI waits for this before showing panels). */
  cameraSettled: boolean;
  screenRect: ScreenRect | null;
  viewInset: ViewInset;

  // ── room state ────────────────────────────────────────
  lightsOn: boolean;
  deskLampOn: boolean;
  bedsideLampOn: boolean;
  fairyMode: FairyMode;
  curtainsOpen: boolean;
  wardrobeOpen: boolean;
  selectedProjectId: string | null;
  certIndex: number;
  /** Current photo in the personal album viewer (panel "photos"). */
  photoIndex: number;
  hovered: InteractableId | null;

  // ── preferences ───────────────────────────────────────
  quality: Quality;
  soundOn: boolean;
  reducedMotion: boolean;

  // ── actions ───────────────────────────────────────────
  setProgress: (progress: number) => void;
  /** Called by the scene once it rendered its first frame with assets loaded. */
  markReady: () => void;
  /** Intro → entering (door opens). */
  enter: () => void;
  /** Called by the camera rig when the walk-in animation finished. */
  finishEntering: () => void;
  /** Jump straight into the room (skip the door animation). */
  skipIntro: () => void;

  focusOn: (focus: FocusId) => void;
  openMonitor: (app?: OsApp) => void;
  openAlbum: (certIndex?: number) => void;
  /** Open the personal photo album on top of the room (the camera does not move). */
  openPhotos: (photoIndex?: number) => void;
  openWardrobe: (projectId?: string | null) => void;
  openSkills: () => void;
  openContact: () => void;
  /** Step back: focused object → overview. */
  back: () => void;
  closePanel: () => void;

  setOsApp: (app: OsApp) => void;
  selectProject: (projectId: string | null) => void;
  setCertIndex: (index: number) => void;
  setPhotoIndex: (index: number) => void;

  toggleLights: () => void;
  setLights: (on: boolean) => void;
  toggleDeskLamp: () => void;
  toggleBedsideLamp: () => void;
  cycleFairy: () => void;
  setFairyMode: (mode: FairyMode) => void;
  toggleCurtains: () => void;

  setHovered: (id: InteractableId | null) => void;
  setCameraSettled: (settled: boolean) => void;
  setScreenRect: (rect: ScreenRect | null) => void;
  setViewInset: (inset: ViewInset) => void;
  setQuality: (quality: Quality) => void;
  toggleSound: () => void;
  setClassic: (classic: boolean) => void;
}

const isBrowser = typeof window !== "undefined";

function readStorage(storage: "local" | "session", key: string): string | null {
  if (!isBrowser) return null;
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: "local" | "session", key: string, value: string) {
  if (!isBrowser) return;
  try {
    (storage === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    /* ignore */
  }
}

function initialClassic(): boolean {
  if (!isBrowser) return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("view") === "text" || window.location.hash === "#text";
}

function initialIntroSeen(): boolean {
  if (!isBrowser) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has("intro")) return false; // ?intro forces the door intro (QA / demos)
  return readStorage("session", "introSeen") === "1";
}

const initialSound = readStorage("local", "sound") !== "off";
setSoundEnabled(initialSound);

export const useRoom = create<RoomState>()((set, get) => ({
  phase: "loading",
  progress: 0,
  introSeen: initialIntroSeen(),
  classic: initialClassic(),

  focus: "overview",
  panel: null,
  osApp: "about",
  cameraSettled: false,
  screenRect: null,
  viewInset: { right: 0, bottom: 0 },

  lightsOn: false,
  deskLampOn: true,
  bedsideLampOn: true,
  fairyMode: "twinkle",
  curtainsOpen: true,
  wardrobeOpen: false,
  selectedProjectId: null,
  certIndex: 0,
  photoIndex: 0,
  hovered: null,

  quality: isBrowser ? detectQuality() : "medium",
  soundOn: initialSound,
  reducedMotion: isBrowser ? prefersReducedMotion() : false,

  setProgress: (progress) => set({ progress: Math.max(get().progress, Math.min(100, Math.round(progress))) }),

  markReady: () => {
    const { phase, introSeen } = get();
    if (phase !== "loading") return;
    set({ progress: 100, phase: introSeen ? "room" : "intro", focus: "overview", cameraSettled: false });
  },

  enter: () => {
    if (get().phase !== "intro") return;
    set({ phase: "entering", cameraSettled: false });
    playSound("door");
  },

  finishEntering: () => {
    if (get().phase !== "entering") return;
    writeStorage("session", "introSeen", "1");
    set({ phase: "room", introSeen: true, focus: "overview", cameraSettled: true });
  },

  skipIntro: () => {
    const { phase } = get();
    if (phase !== "intro" && phase !== "entering") return;
    writeStorage("session", "introSeen", "1");
    set({ phase: "room", introSeen: true, focus: "overview", cameraSettled: false });
  },

  focusOn: (focus) => {
    const s = get();
    if (s.phase !== "room") return;
    const panel = PANEL_FOR_FOCUS[focus];
    if (s.focus === focus) {
      if (s.panel !== panel) set({ panel });
      return;
    }
    set({
      focus,
      panel,
      cameraSettled: false,
      screenRect: null,
      wardrobeOpen: focus === "wardrobe",
      selectedProjectId: focus === "wardrobe" ? s.selectedProjectId : null,
      hovered: null,
    });
    playSound(focus === "wardrobe" ? "open" : "whoosh");
  },

  openMonitor: (app) => {
    if (app) set({ osApp: app });
    get().focusOn("monitor");
  },

  openAlbum: (certIndex) => {
    if (typeof certIndex === "number" && certIndex >= 0) set({ certIndex });
    get().focusOn("album");
  },

  openPhotos: (photoIndex = 0) => {
    if (get().phase !== "room") return;
    set({ panel: "photos", photoIndex: Math.max(0, photoIndex), hovered: null });
    playSound("whoosh");
  },

  openWardrobe: (projectId) => {
    get().focusOn("wardrobe");
    if (projectId !== undefined) set({ selectedProjectId: projectId });
  },

  openSkills: () => get().focusOn("bookshelf"),
  openContact: () => get().focusOn("desk"),

  back: () => {
    const s = get();
    if (s.focus !== "overview") {
      set({
        focus: "overview",
        panel: null,
        wardrobeOpen: false,
        selectedProjectId: null,
        cameraSettled: false,
        screenRect: null,
        viewInset: { right: 0, bottom: 0 },
        hovered: null,
      });
      playSound("close");
    } else if (s.panel) {
      set({ panel: null, viewInset: { right: 0, bottom: 0 } });
      playSound("close");
    }
  },

  closePanel: () => get().back(),

  setOsApp: (osApp) => {
    if (get().osApp === osApp) return;
    set({ osApp });
    playSound("click");
  },

  selectProject: (selectedProjectId) => {
    set({ selectedProjectId });
    playSound("click");
  },

  setCertIndex: (certIndex) => {
    if (get().certIndex === certIndex) return;
    set({ certIndex });
    playSound("page");
  },

  setPhotoIndex: (photoIndex) => {
    if (get().photoIndex === photoIndex) return;
    set({ photoIndex });
    playSound("page");
  },

  toggleLights: () => {
    set({ lightsOn: !get().lightsOn });
    playSound("switch");
  },
  setLights: (lightsOn) => {
    if (get().lightsOn === lightsOn) return;
    set({ lightsOn });
    playSound("switch");
  },
  toggleDeskLamp: () => {
    set({ deskLampOn: !get().deskLampOn });
    playSound("switch");
  },
  toggleBedsideLamp: () => {
    set({ bedsideLampOn: !get().bedsideLampOn });
    playSound("switch");
  },
  cycleFairy: () => {
    const i = FAIRY_MODES.indexOf(get().fairyMode);
    const next = FAIRY_MODES[(i + 1) % FAIRY_MODES.length];
    set({ fairyMode: next });
    playSound(next === "off" ? "click" : "chime");
  },
  setFairyMode: (fairyMode) => {
    if (get().fairyMode === fairyMode) return;
    set({ fairyMode });
    playSound(fairyMode === "off" ? "click" : "chime");
  },
  toggleCurtains: () => {
    set({ curtainsOpen: !get().curtainsOpen });
    playSound("open");
  },

  setHovered: (hovered) => {
    if (get().hovered !== hovered) set({ hovered });
  },
  setCameraSettled: (cameraSettled) => {
    if (get().cameraSettled !== cameraSettled) set({ cameraSettled });
  },
  setScreenRect: (screenRect) => {
    const prev = get().screenRect;
    if (
      prev &&
      screenRect &&
      Math.abs(prev.x - screenRect.x) < 0.5 &&
      Math.abs(prev.y - screenRect.y) < 0.5 &&
      Math.abs(prev.width - screenRect.width) < 0.5 &&
      Math.abs(prev.height - screenRect.height) < 0.5
    ) {
      return;
    }
    set({ screenRect });
  },
  setViewInset: (viewInset) => {
    const prev = get().viewInset;
    if (prev.right === viewInset.right && prev.bottom === viewInset.bottom) return;
    set({ viewInset });
  },
  setQuality: (quality) => {
    if (get().quality !== quality) set({ quality });
  },
  toggleSound: () => {
    const soundOn = !get().soundOn;
    setSoundEnabled(soundOn);
    writeStorage("local", "sound", soundOn ? "on" : "off");
    set({ soundOn });
    if (soundOn) playSound("click");
  },
  setClassic: (classic) => {
    if (get().classic === classic) return;
    if (classic) {
      set({ classic: true, hovered: null, panel: null, focus: "overview" });
    } else {
      // Coming back from the text version: reload the scene and skip the door intro.
      set({ classic: false, phase: "loading", progress: 0, focus: "overview", panel: null, cameraSettled: false });
    }
  },
}));
