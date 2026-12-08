/**
 * "Lampu kelap-kelip": warm fairy-light strands sagging along the top of the walls.
 * All bulbs are ONE instanced mesh whose per-instance colors are updated every frame (values > 1 → bloom).
 * Modes: warm (steady, breathing), twinkle (each bulb sparkles at its own pace), party (slow color waves), off.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useRoom } from "../../store/useRoom";
import { FAIRY_BULB_SPACING, FAIRY_STRANDS } from "../layout";
import { palette } from "../palette";
import { rng } from "../textures";
import { Interactive } from "../Interactive";

interface Bulb {
  p: THREE.Vector3;
  phase: number;
  speed: number;
  t: number; // position along all strands (0..1), for color waves
}

function buildStrands() {
  const r = rng(424242);
  const bulbs: Bulb[] = [];
  const wires: THREE.Vector3[][] = [];
  for (const strand of FAIRY_STRANDS) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < strand.points.length - 1; i++) {
      const a = new THREE.Vector3(...strand.points[i]);
      const b = new THREE.Vector3(...strand.points[i + 1]);
      const n = Math.max(2, Math.ceil(a.distanceTo(b) / FAIRY_BULB_SPACING));
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const p = a.clone().lerp(b, u);
        p.y -= strand.sag * 4 * u * (1 - u);
        pts.push(p);
      }
    }
    pts.push(new THREE.Vector3(...strand.points[strand.points.length - 1]));
    wires.push(pts);
    for (const p of pts) {
      if (bulbs.some((bb) => bb.p.distanceToSquared(p) < 0.0025)) continue;
      // bulbs hang 2 cm below the wire with a tiny random offset
      const q = p.clone();
      q.y -= 0.02 + r() * 0.01;
      bulbs.push({ p: q, phase: r() * Math.PI * 2, speed: 0.6 + r() * 1.6, t: 0 });
    }
  }
  bulbs.forEach((b, i) => (b.t = i / bulbs.length));
  return { bulbs, wires };
}

const WARM = new THREE.Color(palette.fairyWarm);
const PARTY = palette.fairyColors.map((c) => new THREE.Color(c));
const DARK = new THREE.Color(0.06, 0.05, 0.04);

export function FairyLights() {
  const { bulbs, wires } = useMemo(buildStrands, []);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const fills = useRef<Array<THREE.PointLight | null>>([]);
  const current = useMemo(() => bulbs.map(() => new THREE.Color(0, 0, 0)), [bulbs]);
  const tmp = useMemo(() => new THREE.Color(), []);

  const wireGeometries = useMemo(
    () => wires.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.0025, 4, false)),
    [wires],
  );
  const hitGeometries = useMemo(
    () => wires.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.05, 4, false)),
    [wires],
  );

  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    bulbs.forEach((b, i) => {
      d.position.copy(b.p);
      d.updateMatrix();
      mesh.current.setMatrixAt(i, d.matrix);
      mesh.current.setColorAt(i, DARK);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [bulbs]);

  // fill lights spread along the strands
  const fillPositions = useMemo(() => {
    const pick = [0.15, 0.5, 0.85].map((f) => bulbs[Math.floor(f * (bulbs.length - 1))].p.clone());
    return pick.map((p) => p.setY(p.y - 0.15));
  }, [bulbs]);

  useFrame((state, delta) => {
    const s = useRoom.getState();
    const t = state.clock.elapsedTime;
    const mode = s.fairyMode;
    const still = s.reducedMotion;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 6); // smoothing toward target colors
    let sum = 0;
    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      if (mode === "off") {
        tmp.copy(DARK);
      } else if (mode === "warm") {
        tmp.copy(WARM).multiplyScalar(1.9 + (still ? 0 : Math.sin(t * 0.9 + b.phase) * 0.18));
      } else if (mode === "twinkle") {
        const wave = still ? 0.6 : Math.pow(0.5 + 0.5 * Math.sin(t * b.speed + b.phase), 3);
        tmp.copy(WARM).multiplyScalar(0.35 + 2.6 * wave);
      } else {
        const x = ((b.t * 3 + (still ? 0 : t * 0.12)) % 1) * PARTY.length;
        const a = Math.floor(x);
        tmp.copy(PARTY[a % PARTY.length]).lerp(PARTY[(a + 1) % PARTY.length], x - a).multiplyScalar(2.1);
      }
      current[i].lerp(tmp, k);
      mesh.current.setColorAt(i, current[i]);
      sum += current[i].r + current[i].g + current[i].b;
    }
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    const avg = sum / (bulbs.length * 3); // ~0 (off) … ~2
    for (const l of fills.current) {
      if (!l) continue;
      l.intensity = avg * 0.55;
      if (mode === "party") l.color.setHSL((t * 0.05) % 1, 0.6, 0.6);
      else l.color.copy(WARM);
    }
  });

  return (
    <Interactive id="fairy" outline={false} onActivate={() => useRoom.getState().cycleFairy()}>
      <group>
        {wireGeometries.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color="#1b1a17" roughness={0.6} />
          </mesh>
        ))}
        <instancedMesh ref={mesh} args={[undefined, undefined, bulbs.length]}>
          <sphereGeometry args={[0.014, 10, 8]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        {/* invisible, larger hit area along the strands for easier clicking */}
        {hitGeometries.map((g, i) => (
          <mesh key={`hit${i}`} geometry={g} visible={false} />
        ))}
      </group>
      {fillPositions.map((p, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            fills.current[i] = l;
          }}
          position={p}
          decay={2}
          distance={5}
          intensity={0}
          color={palette.fairyWarm}
        />
      ))}
    </Interactive>
  );
}
