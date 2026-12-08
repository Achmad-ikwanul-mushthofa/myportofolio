/** Camera math helpers (pure; no React). */
import * as THREE from "three";
import { FOCUS_FOV, OVERVIEW_POSE, ROOM, type FocusPose } from "../layout";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

const DEG = Math.PI / 180;

/** Vertical FOV for the overview so that at least ±minHalfHFovDeg is visible horizontally. */
export function overviewFov(aspect: number): number {
  const v = 2 * Math.atan(Math.tan(OVERVIEW_POSE.minHalfHFovDeg * DEG) / Math.max(aspect, 0.2)) / DEG;
  return THREE.MathUtils.clamp(v, OVERVIEW_POSE.minFov, OVERVIEW_POSE.maxFov);
}

/** Distance from `origin` along unit `dir` until the ray leaves the camera bounds. */
function exitDistance(origin: THREE.Vector3, dir: THREE.Vector3): number {
  const b = ROOM.cameraBounds;
  let t = Infinity;
  const axes: Array<[number, number, number, number]> = [
    [origin.x, dir.x, b.minX, b.maxX],
    [origin.y, dir.y, b.minY, b.maxY],
    [origin.z, dir.z, b.minZ, b.maxZ],
  ];
  for (const [o, d, min, max] of axes) {
    if (d > 1e-6) t = Math.min(t, (max - o) / d);
    else if (d < -1e-6) t = Math.min(t, (min - o) / d);
  }
  return Math.max(0.4, t);
}

export interface FreeViewport {
  width: number;
  height: number;
  /** Pixels covered by an HTML panel on the right / a bottom sheet. */
  insetRight: number;
  insetBottom: number;
}

const tmpDir = new THREE.Vector3();

/**
 * Pose that frames `pose.fit` inside the FREE part of the viewport (the camera's view offset later
 * shifts the projection so the target sits in the middle of that free area). Returns the vertical FOV.
 */
export function computeFocusPose(pose: FocusPose, vp: FreeViewport, outPos: THREE.Vector3, outTarget: THREE.Vector3): number {
  const freeW = Math.max(160, vp.width - vp.insetRight);
  const freeH = Math.max(160, vp.height - vp.insetBottom);
  // Half extents (in "tan units" of the full-height FOV) that the free area can show.
  const kH = (pose.fit[1] / 2) * (vp.height / freeH);
  const kW = (pose.fit[0] / 2) * (vp.height / freeW);
  const k = 1.08 * Math.max(kH, kW);

  let fov = pose.fov ?? FOCUS_FOV;
  let d = k / Math.tan((fov / 2) * DEG);

  outTarget.set(pose.target[0], pose.target[1], pose.target[2]);
  tmpDir.set(pose.dir[0], pose.dir[1], pose.dir[2]).normalize();
  const maxD = exitDistance(outTarget, tmpDir);
  if (d > maxD) {
    // Can't step back far enough (wall behind the camera) → widen the FOV instead.
    d = maxD;
    fov = Math.min(85, (2 * Math.atan(k / d)) / DEG);
  }
  outPos.copy(outTarget).addScaledVector(tmpDir, d);
  return fov;
}
