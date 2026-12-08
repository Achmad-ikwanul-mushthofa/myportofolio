/**
 * Room shell: floor, ceiling, walls (window opening on the left wall, door opening in the front wall),
 * wainscot panels with chair rail, baseboards, crown molding and door/window casings.
 * Walls sit OUTSIDE the interior bounds and cast shadows (so moonlight only enters through the window).
 */
import { useMemo } from "react";
import * as THREE from "three";
import { DOOR, ROOM, WINDOW } from "../layout";
import { palette } from "../palette";
import { canvasTexture, floorTexture, paintTexture, shade } from "../textures";
import { mat } from "../materials";

type V3 = [number, number, number];
const W = ROOM.wall;
const win = {
  z0: WINDOW.center[2] - WINDOW.size[0] / 2,
  z1: WINDOW.center[2] + WINDOW.size[0] / 2,
  y0: WINDOW.center[1] - WINDOW.size[1] / 2,
  y1: WINDOW.center[1] + WINDOW.size[1] / 2,
};
const door = { x0: DOOR.centerX - DOOR.width / 2, x1: DOOR.centerX + DOOR.width / 2, h: DOOR.height };
const FRONT_OUTER_RIGHT = 4.4; // the front wall continues past the room so the hallway end wall is closed
const CASING = 0.09;

function wainscotTexture(repeatX: number) {
  return canvasTexture(
    "wainscot",
    256,
    512,
    (ctx, w, h) => {
      const base = palette.wallLower;
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const m = 30;
      const top = 64;
      const bottom = 96;
      ctx.lineWidth = 8;
      ctx.strokeStyle = shade(base, 0.2);
      ctx.beginPath();
      ctx.moveTo(m, h - bottom);
      ctx.lineTo(m, top);
      ctx.lineTo(w - m, top);
      ctx.stroke();
      ctx.strokeStyle = shade(base, -0.42);
      ctx.beginPath();
      ctx.moveTo(w - m, top);
      ctx.lineTo(w - m, h - bottom);
      ctx.lineTo(m, h - bottom);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = shade(base, -0.2);
      ctx.strokeRect(m + 12, top + 12, w - 2 * m - 24, h - top - bottom - 24);
    },
    { repeat: [repeatX, 1] },
  );
}

interface Run {
  /** center of the run on the wall surface (y ignored) */
  x: number;
  z: number;
  rotY: number;
  length: number;
}

const RUNS: Run[] = [
  { x: 0, z: ROOM.minZ, rotY: 0, length: 7 },
  { x: ROOM.minX, z: 0, rotY: Math.PI / 2, length: 6 },
  { x: ROOM.maxX, z: 0, rotY: -Math.PI / 2, length: 6 },
  { x: (ROOM.minX + door.x0 - CASING) / 2, z: ROOM.maxZ, rotY: Math.PI, length: door.x0 - CASING - ROOM.minX },
  { x: (ROOM.maxX + door.x1 + CASING) / 2, z: ROOM.maxZ, rotY: Math.PI, length: ROOM.maxX - door.x1 - CASING },
];
const CROWN_RUNS: Run[] = [RUNS[0], RUNS[1], RUNS[2], { x: 0, z: ROOM.maxZ, rotY: Math.PI, length: 7 }];

/** A strip against a wall: `depth` sticks out into the room. */
function Strip({ run, y, h, depth, material }: { run: Run; y: number; h: number; depth: number; material: THREE.Material }) {
  const n = new THREE.Vector3(Math.sin(run.rotY), 0, Math.cos(run.rotY)); // inward normal
  return (
    <mesh
      position={[run.x + n.x * (depth / 2), y, run.z + n.z * (depth / 2)]}
      rotation-y={run.rotY}
      material={material}
      castShadow={false}
      receiveShadow
    >
      <boxGeometry args={[run.length, h, depth]} />
    </mesh>
  );
}

export function Shell() {
  const m = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({ map: paintTexture(palette.wall, [3, 2], 0.05), roughness: 0.92 });
    const hall = new THREE.MeshStandardMaterial({ map: paintTexture(palette.hallwayWall, [3, 2], 0.06), roughness: 0.9 });
    const floor = new THREE.MeshStandardMaterial({ map: floorTexture(palette.floor, [3.5, 3]), roughness: 0.48 });
    const ceiling = new THREE.MeshStandardMaterial({ map: paintTexture(palette.ceiling, [3, 3], 0.03), roughness: 1 });
    const wainscots = RUNS.map(
      (r) => new THREE.MeshStandardMaterial({ map: wainscotTexture(Math.max(1, Math.round(r.length / 0.82))), roughness: 0.7 }),
    );
    return { wall, hall, floor, ceiling, wainscots, front: [wall, wall, wall, wall, hall, wall] as THREE.Material[] };
  }, []);

  const walls: Array<{ p: V3; s: V3; front?: boolean }> = [
    // back
    { p: [0, 1.5, ROOM.minZ - W / 2], s: [7 + 2 * W, 3, W] },
    // right
    { p: [ROOM.maxX + W / 2, 1.5, 0], s: [W, 3, 6] },
    // left (window opening)
    { p: [ROOM.minX - W / 2, win.y0 / 2, 0], s: [W, win.y0, 6] },
    { p: [ROOM.minX - W / 2, (win.y1 + 3) / 2, 0], s: [W, 3 - win.y1, 6] },
    { p: [ROOM.minX - W / 2, (win.y0 + win.y1) / 2, (ROOM.minZ + win.z0) / 2], s: [W, win.y1 - win.y0, win.z0 - ROOM.minZ] },
    { p: [ROOM.minX - W / 2, (win.y0 + win.y1) / 2, (win.z1 + ROOM.maxZ) / 2], s: [W, win.y1 - win.y0, ROOM.maxZ - win.z1] },
    // front (door opening)
    { p: [(ROOM.minX - W + door.x0) / 2, 1.5, ROOM.maxZ + W / 2], s: [door.x0 - (ROOM.minX - W), 3, W], front: true },
    { p: [(door.x1 + FRONT_OUTER_RIGHT) / 2, 1.5, ROOM.maxZ + W / 2], s: [FRONT_OUTER_RIGHT - door.x1, 3, W], front: true },
    { p: [DOOR.centerX, (door.h + 3) / 2, ROOM.maxZ + W / 2], s: [DOOR.width, 3 - door.h, W], front: true },
  ];

  const trim = mat.trim();
  const winMidY = (win.y0 + win.y1) / 2;

  return (
    <group>
      {/* floor & ceiling */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} material={m.floor} receiveShadow>
        <planeGeometry args={[7.2, 6.2]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, ROOM.height, 0]} material={m.ceiling}>
        <planeGeometry args={[7.2, 6.2]} />
      </mesh>

      {walls.map((w, i) => (
        <mesh key={i} position={w.p} material={w.front ? m.front : m.wall} castShadow receiveShadow>
          <boxGeometry args={w.s} />
        </mesh>
      ))}

      {/* wainscot, chair rail, baseboard */}
      {RUNS.map((r, i) => (
        <group key={i}>
          <Strip run={r} y={0.475} h={0.95} depth={0.014} material={m.wainscots[i]} />
          <Strip run={r} y={0.955} h={0.036} depth={0.034} material={trim} />
          <Strip run={r} y={0.06} h={0.12} depth={0.022} material={trim} />
        </group>
      ))}
      {CROWN_RUNS.map((r, i) => (
        <Strip key={i} run={r} y={ROOM.height - 0.04} h={0.08} depth={0.055} material={trim} />
      ))}

      {/* door casing, both faces */}
      {[ROOM.maxZ - 0.012, ROOM.maxZ + W + 0.012].map((z) => (
        <group key={z}>
          <mesh position={[door.x0 - CASING / 2, (door.h + CASING) / 2, z]} material={trim}>
            <boxGeometry args={[CASING, door.h + CASING, 0.026]} />
          </mesh>
          <mesh position={[door.x1 + CASING / 2, (door.h + CASING) / 2, z]} material={trim}>
            <boxGeometry args={[CASING, door.h + CASING, 0.026]} />
          </mesh>
          <mesh position={[DOOR.centerX, door.h + CASING / 2, z]} material={trim}>
            <boxGeometry args={[DOOR.width + CASING * 2, CASING, 0.03]} />
          </mesh>
        </group>
      ))}

      {/* window casing, stool (sill) and apron */}
      <group position={[ROOM.minX + 0.013, 0, 0]}>
        <mesh position={[0, winMidY + CASING / 2, win.z0 - CASING / 2]} material={trim}>
          <boxGeometry args={[0.026, win.y1 - win.y0 + CASING, CASING]} />
        </mesh>
        <mesh position={[0, winMidY + CASING / 2, win.z1 + CASING / 2]} material={trim}>
          <boxGeometry args={[0.026, win.y1 - win.y0 + CASING, CASING]} />
        </mesh>
        <mesh position={[0, win.y1 + CASING / 2, WINDOW.center[2]]} material={trim}>
          <boxGeometry args={[0.03, CASING, win.z1 - win.z0 + CASING * 2]} />
        </mesh>
      </group>
      <mesh position={[ROOM.minX + 0.07, win.y0 - 0.018, WINDOW.center[2]]} material={trim} castShadow receiveShadow>
        <boxGeometry args={[0.17, 0.036, win.z1 - win.z0 + 0.3]} />
      </mesh>
      <mesh position={[ROOM.minX + 0.012, win.y0 - 0.075, WINDOW.center[2]]} material={trim}>
        <boxGeometry args={[0.024, 0.075, win.z1 - win.z0 + 0.14]} />
      </mesh>
    </group>
  );
}
