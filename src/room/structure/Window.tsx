/**
 * Window in the left wall with a night view: gradient sky with stars, a glowing moon, a distant
 * Jakarta-like skyline with lit windows and blinking aviation lights, plus curtains that open/close.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { easing } from "maath";
import { useRoom } from "../../store/useRoom";
import { ROOM, WINDOW } from "../layout";
import { palette } from "../palette";
import { canvasTexture, fabricTexture, rng } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";

const win = {
  z0: WINDOW.center[2] - WINDOW.size[0] / 2,
  z1: WINDOW.center[2] + WINDOW.size[0] / 2,
  y0: WINDOW.center[1] - WINDOW.size[1] / 2,
  y1: WINDOW.center[1] + WINDOW.size[1] / 2,
};
const SASH_X = ROOM.minX - ROOM.wall / 2;
const CURTAIN_X = ROOM.minX + 0.2; // in front of the window stool
const ROD_Y = win.y1 + 0.2;
const CURTAIN_TOP = ROD_Y - 0.03;
const CURTAIN_BOTTOM = 0.05;

function skyTexture() {
  return canvasTexture("night-sky", 1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#070b1c");
    g.addColorStop(0.45, palette.nightSky);
    g.addColorStop(0.72, palette.nightSkyHorizon);
    g.addColorStop(0.8, "#3a3f63");
    g.addColorStop(1, "#1a1d33");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let i = 0; i < 420; i++) {
      const y = Math.pow(r(), 1.6) * h * 0.7;
      const s = r() < 0.08 ? 1.6 : 0.8;
      ctx.globalAlpha = 0.35 + r() * 0.6;
      ctx.fillStyle = r() < 0.2 ? "#cfe0ff" : "#ffffff";
      ctx.beginPath();
      ctx.arc(r() * w, y, s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function haloTexture() {
  return canvasTexture("moon-halo", 256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(220,230,255,0.55)");
    g.addColorStop(0.25, "rgba(170,190,255,0.22)");
    g.addColorStop(1, "rgba(120,140,220,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function moonTexture() {
  return canvasTexture("moon-disc", 256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.45, h * 0.42, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#dfe6f7");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    const r = rng(9);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(150,160,190,${0.12 + r() * 0.15})`;
      ctx.beginPath();
      ctx.arc(w * (0.25 + r() * 0.5), h * (0.25 + r() * 0.5), 6 + r() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Distant city: dark towers (instanced) + lit windows (instanced, glowing) + aviation lights. */
function Skyline() {
  const towers = useRef<THREE.InstancedMesh>(null!);
  const lights = useRef<THREE.InstancedMesh>(null!);
  const beacons = useRef<THREE.Group>(null!);
  const data = useMemo(() => {
    const r = rng(2024);
    const list: Array<{ x: number; z: number; w: number; d: number; top: number }> = [];
    let z = -9;
    while (z < 9) {
      const w = 0.5 + r() * 1.1;
      const far = r() < 0.45;
      list.push({ x: far ? -12.5 - r() * 1.5 : -9.6 - r() * 1.2, z: z + w / 2, w, d: 0.8 + r() * 0.8, top: -1.4 + r() * (far ? 4.2 : 2.6) });
      z += w * (0.55 + r() * 0.6);
    }
    const wins: Array<{ x: number; y: number; z: number; c: THREE.Color }> = [];
    const warm = new THREE.Color(palette.fairyWarm).multiplyScalar(1.4);
    const cool = new THREE.Color("#bcd2ff").multiplyScalar(1.1);
    for (const b of list) {
      const face = b.x + b.d / 2 + 0.002;
      for (let y = b.top - 0.25; y > -6; y -= 0.22) {
        for (let zz = b.z - b.w / 2 + 0.12; zz < b.z + b.w / 2 - 0.08; zz += 0.16) {
          if (r() < 0.2) wins.push({ x: face, y, z: zz, c: r() < 0.72 ? warm : cool });
        }
      }
    }
    const tall = [...list].sort((a, b) => b.top - a.top).slice(0, 3);
    return { list, wins: wins.slice(0, 900), tall };
  }, []);

  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    data.list.forEach((b, i) => {
      const h = b.top + 7;
      d.position.set(b.x, b.top - h / 2, b.z);
      d.scale.set(b.d, h, b.w);
      d.updateMatrix();
      towers.current.setMatrixAt(i, d.matrix);
    });
    towers.current.instanceMatrix.needsUpdate = true;
    d.scale.set(1, 1, 1);
    d.rotation.set(0, Math.PI / 2, 0);
    data.wins.forEach((w, i) => {
      d.position.set(w.x, w.y, w.z);
      d.updateMatrix();
      lights.current.setMatrixAt(i, d.matrix);
      lights.current.setColorAt(i, w.c);
    });
    lights.current.instanceMatrix.needsUpdate = true;
    if (lights.current.instanceColor) lights.current.instanceColor.needsUpdate = true;
    towers.current.computeBoundingSphere();
    lights.current.computeBoundingSphere();
  }, [data]);

  const beaconMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2), toneMapped: false }), []);
  useFrame((state) => {
    const on = Math.sin(state.clock.elapsedTime * 2.2) > 0.6;
    beaconMat.color.setRGB(on ? 4 : 0.25, on ? 0.3 : 0.02, on ? 0.2 : 0.02);
  });

  return (
    <group>
      <instancedMesh ref={towers} args={[undefined, undefined, data.list.length]}>
        <boxGeometry />
        <meshBasicMaterial color="#0a1020" />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, data.wins.length]}>
        <planeGeometry args={[0.07, 0.09]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <group ref={beacons}>
        {data.tall.map((b, i) => (
          <mesh key={i} position={[b.x + b.d / 2, b.top + 0.06, b.z]} material={beaconMat}>
            <sphereGeometry args={[0.05, 8, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** One curtain panel; `anchor` edge stays at the window side, the free edge travels. */
function Curtain({ side }: { side: "left" | "right" }) {
  const mesh = useRef<THREE.Mesh>(null!);
  const st = useRef({ open: 1 });
  const SEG_U = 44;
  const SEG_V = 10;
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, SEG_U, SEG_V), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ map: fabricTexture(palette.curtain, [3, 6]), roughness: 0.95, side: THREE.DoubleSide }),
    [],
  );
  const [openA, openB] = side === "left" ? WINDOW.curtainLeftZ : WINDOW.curtainRightZ;
  const anchorZ = side === "left" ? openA : openB; // outer edge (fixed)
  const openWidth = Math.abs(openB - openA);
  const closedWidth = Math.abs(WINDOW.center[2] - anchorZ) + 0.02;
  const dirZ = side === "left" ? 1 : -1;

  const update = (open: number) => {
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const width = THREE.MathUtils.lerp(closedWidth, openWidth, open);
    const folds = THREE.MathUtils.lerp(9, 6, open);
    const amp = THREE.MathUtils.lerp(0.018, 0.045, open);
    const height = CURTAIN_TOP - CURTAIN_BOTTOM;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % (SEG_U + 1)) / SEG_U;
      const v = Math.floor(i / (SEG_U + 1)) / SEG_V; // 0 top → 1 bottom
      const flare = 1 + v * 0.35;
      pos.setXYZ(
        i,
        CURTAIN_X + Math.sin(u * folds * Math.PI * 2) * amp * flare + amp,
        CURTAIN_TOP - v * height,
        anchorZ + dirZ * u * width * (1 + v * 0.04 * open),
      );
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };

  useLayoutEffect(() => update(1), []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, delta) => {
    const s = useRoom.getState();
    const goal = s.curtainsOpen ? 1 : 0;
    if (Math.abs(st.current.open - goal) < 0.002) return;
    easing.damp(st.current, "open", goal, s.reducedMotion ? 0.05 : 0.45, Math.min(delta, 0.1));
    update(st.current.open);
  });

  return <mesh ref={mesh} geometry={geometry} material={material} castShadow receiveShadow />;
}

export function Window() {
  const m = useMemo(
    () => ({
      sky: new THREE.MeshBasicMaterial({ map: skyTexture(), toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      moon: new THREE.MeshBasicMaterial({ map: moonTexture(), transparent: true, color: new THREE.Color(1.5, 1.5, 1.6), toneMapped: false }),
      glass: new THREE.MeshStandardMaterial({ color: "#a9c0ea", transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false }),
    }),
    [],
  );
  const trim = mat.trim();
  const brass = mat.brass();
  const W = win.z1 - win.z0;
  const H = win.y1 - win.y0;
  const cz = WINDOW.center[2];
  const cy = WINDOW.center[1];
  const bar = 0.045;

  return (
    <group>
      {/* outside */}
      <mesh position={[-16, 2, 0]} rotation-y={Math.PI / 2} material={m.sky}>
        <planeGeometry args={[44, 22]} />
      </mesh>
      <group position={[-11.5, 3.0, -2.4]} rotation-y={Math.PI / 2}>
        <mesh material={m.halo} scale={3.4}>
          <planeGeometry />
        </mesh>
        <mesh material={m.moon} position={[0, 0, 0.01]}>
          <circleGeometry args={[0.42, 48]} />
        </mesh>
      </group>
      <Skyline />

      {/* sash: frame + mullions + glass (inside the wall opening) */}
      <Interactive id="window" onActivate={() => useRoom.getState().focusOn("window")}>
        <group position={[SASH_X, cy, cz]}>
          {[
            [0, H / 2 - bar / 2, 0, bar, W],
            [0, -H / 2 + bar / 2, 0, bar, W],
            [0, 0, W / 2 - bar / 2, H, bar],
            [0, 0, -W / 2 + bar / 2, H, bar],
            [0, 0, 0, H, bar * 0.6],
            [0, 0.08, 0, bar * 0.6, W],
          ].map(([x, y, z, h, w], i) => (
            <mesh key={i} position={[x, y, z]} material={trim} castShadow>
              <boxGeometry args={[0.05, h, w]} />
            </mesh>
          ))}
          <mesh rotation-y={Math.PI / 2} material={m.glass}>
            <planeGeometry args={[W, H]} />
          </mesh>
        </group>
      </Interactive>

      {/* curtain rod + curtains */}
      <mesh position={[CURTAIN_X + 0.04, ROD_Y, cz]} rotation-x={Math.PI / 2} material={brass}>
        <cylinderGeometry args={[0.012, 0.012, W + 0.75, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[CURTAIN_X + 0.04, ROD_Y, cz + s * (W / 2 + 0.38)]} material={brass}>
          <sphereGeometry args={[0.025, 14, 10]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`b${s}`} position={[(ROOM.minX + CURTAIN_X + 0.04) / 2, ROD_Y, cz + s * (W / 2 + 0.3)]} rotation-z={Math.PI / 2} material={brass}>
          <cylinderGeometry args={[0.008, 0.008, CURTAIN_X + 0.04 - ROOM.minX, 8]} />
        </mesh>
      ))}
      <Interactive id="window" onActivate={() => useRoom.getState().toggleCurtains()}>
        <Curtain side="left" />
        <Curtain side="right" />
      </Interactive>
    </group>
  );
}
