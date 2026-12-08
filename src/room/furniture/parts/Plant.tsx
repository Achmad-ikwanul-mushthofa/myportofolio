/**
 * Potted plants built from one instanced leaf geometry per plant (1–2 draw calls each).
 * kinds: leafy (small bushy), monstera (big split leaves), snake (tall upright), succulent (rosette),
 * trailing (hangs over a shelf edge). The pot's base sits at the group origin.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useRoom } from "../../../store/useRoom";
import { rng } from "../../textures";
import { mat } from "../../materials";

export type PlantKind = "leafy" | "monstera" | "snake" | "succulent" | "trailing";

interface PlantProps {
  kind?: PlantKind;
  seed?: number;
  scale?: number;
  potMaterial?: "terracotta" | "cream";
  sway?: boolean;
}

const POTS: Record<PlantKind, { rTop: number; rBottom: number; h: number }> = {
  leafy: { rTop: 0.11, rBottom: 0.085, h: 0.15 },
  monstera: { rTop: 0.21, rBottom: 0.16, h: 0.36 },
  snake: { rTop: 0.15, rBottom: 0.12, h: 0.42 },
  succulent: { rTop: 0.055, rBottom: 0.045, h: 0.065 },
  trailing: { rTop: 0.065, rBottom: 0.05, h: 0.085 },
};

const geoCache = new Map<PlantKind, THREE.BufferGeometry>();

function leafGeometry(kind: PlantKind): THREE.BufferGeometry {
  const hit = geoCache.get(kind);
  if (hit) return hit;
  const s = new THREE.Shape();
  if (kind === "monstera") {
    s.moveTo(0, 0);
    s.bezierCurveTo(0.38, -0.08, 0.64, 0.3, 0.47, 0.68);
    s.bezierCurveTo(0.33, 0.96, 0.08, 1.0, 0, 0.98);
    s.bezierCurveTo(-0.08, 1.0, -0.33, 0.96, -0.47, 0.68);
    s.bezierCurveTo(-0.64, 0.3, -0.38, -0.08, 0, 0);
    for (const [x, y, rx, ry] of [
      [0.24, 0.42, 0.045, 0.1],
      [-0.24, 0.42, 0.045, 0.1],
      [0.22, 0.7, 0.04, 0.08],
      [-0.22, 0.7, 0.04, 0.08],
      [0.36, 0.25, 0.03, 0.07],
      [-0.36, 0.25, 0.03, 0.07],
    ]) {
      const hole = new THREE.Path();
      hole.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, Math.sign(x) * 0.5);
      s.holes.push(hole);
    }
  } else if (kind === "snake") {
    s.moveTo(-0.09, 0);
    s.quadraticCurveTo(-0.11, 0.6, 0, 1);
    s.quadraticCurveTo(0.11, 0.6, 0.09, 0);
    s.lineTo(-0.09, 0);
  } else if (kind === "succulent") {
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.42, 0.35, 0, 1);
    s.quadraticCurveTo(-0.42, 0.35, 0, 0);
  } else {
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.36, 0.38, 0, 1);
    s.quadraticCurveTo(-0.36, 0.38, 0, 0);
  }
  const g = new THREE.ShapeGeometry(s, 10);
  // curl the leaf backwards a little so it doesn't look like cardboard
  const pos = g.attributes.position as THREE.BufferAttribute;
  const bend = kind === "snake" ? 0.06 : kind === "succulent" ? -0.25 : 0.28;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -bend * y * y + Math.abs(x) * (kind === "monstera" ? 0.12 : 0.18));
  }
  g.computeVertexNormals();
  geoCache.set(kind, g);
  return g;
}

interface LeafSpec {
  count: number;
  size: [number, number];
  height: [number, number];
  tilt: [number, number];
}

const SPECS: Record<PlantKind, LeafSpec> = {
  leafy: { count: 16, size: [0.09, 0.14], height: [0.02, 0.1], tilt: [0.35, 1.1] },
  monstera: { count: 9, size: [0.24, 0.34], height: [0.25, 0.75], tilt: [0.55, 1.15] },
  snake: { count: 9, size: [0.55, 0.85], height: [0, 0.02], tilt: [0.02, 0.22] },
  succulent: { count: 14, size: [0.035, 0.06], height: [0, 0.015], tilt: [0.5, 1.25] },
  trailing: { count: 22, size: [0.04, 0.06], height: [-0.35, 0.03], tilt: [0.3, 1.4] },
};

export function Plant({ kind = "leafy", seed = 1, scale = 1, potMaterial = "terracotta", sway = true }: PlantProps) {
  const leaves = useRef<THREE.InstancedMesh>(null!);
  const stems = useRef<THREE.InstancedMesh>(null!);
  const swayGroup = useRef<THREE.Group>(null!);
  const pot = POTS[kind];
  const spec = SPECS[kind];
  const geometry = useMemo(() => leafGeometry(kind), [kind]);
  const stemGeometry = useMemo(() => new THREE.CylinderGeometry(0.006, 0.008, 1, 5).translate(0, 0.5, 0), []);
  const leafMat = kind === "snake" ? mat.leafDark() : mat.leaf();

  useLayoutEffect(() => {
    const r = rng(seed * 7919 + kind.length);
    const d = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < spec.count; i++) {
      const yaw = (i / spec.count) * Math.PI * 2 + r() * 0.8;
      const size = spec.size[0] + r() * (spec.size[1] - spec.size[0]);
      const tilt = spec.tilt[0] + r() * (spec.tilt[1] - spec.tilt[0]);
      const h = spec.height[0] + r() * (spec.height[1] - spec.height[0]);
      const spread = kind === "monstera" ? 0.05 + r() * 0.1 : kind === "trailing" ? pot.rTop * 0.9 : r() * pot.rTop * 0.45;
      const baseX = Math.sin(yaw) * spread;
      const baseZ = Math.cos(yaw) * spread;
      const baseY = pot.h - 0.01 + Math.max(0, h);
      if (kind === "trailing") {
        // hanging chains of small leaves over the rim
        const hang = -h;
        d.position.set(Math.sin(yaw) * (pot.rTop + 0.01), pot.h - Math.max(0, hang), Math.cos(yaw) * (pot.rTop + 0.01));
        d.rotation.set(Math.PI - tilt * 0.6, yaw, 0, "YXZ");
      } else {
        d.position.set(baseX, baseY, baseZ);
        d.rotation.set(tilt, yaw, 0, "YXZ");
      }
      d.scale.setScalar(size);
      d.updateMatrix();
      leaves.current.setMatrixAt(i, d.matrix);

      if (kind === "monstera") {
        // stem from the soil to the leaf base
        const from = new THREE.Vector3(baseX * 0.3, pot.h - 0.02, baseZ * 0.3);
        const to = new THREE.Vector3(baseX, baseY, baseZ);
        const dir = to.clone().sub(from);
        d.position.copy(from);
        d.quaternion.setFromUnitVectors(up, dir.clone().normalize());
        d.scale.set(1, dir.length(), 1);
        d.updateMatrix();
        stems.current.setMatrixAt(i, d.matrix);
        d.rotation.set(0, 0, 0);
      }
    }
    leaves.current.instanceMatrix.needsUpdate = true;
    leaves.current.computeBoundingSphere();
    if (kind === "monstera") {
      stems.current.instanceMatrix.needsUpdate = true;
      stems.current.computeBoundingSphere();
    }
  }, [kind, seed, spec, pot]);

  useFrame((state) => {
    if (!sway || !swayGroup.current || useRoom.getState().reducedMotion) return;
    const t = state.clock.elapsedTime + seed * 3.1;
    swayGroup.current.rotation.z = Math.sin(t * 0.6) * 0.012;
    swayGroup.current.rotation.x = Math.sin(t * 0.45 + 1) * 0.01;
  });

  return (
    <group scale={scale}>
      <mesh position={[0, pot.h / 2, 0]} material={potMaterial === "cream" ? mat.potCream() : mat.potTerracotta()} castShadow receiveShadow>
        <cylinderGeometry args={[pot.rTop, pot.rBottom, pot.h, 28]} />
      </mesh>
      <mesh position={[0, pot.h - 0.012, 0]} rotation-x={-Math.PI / 2} material={mat.soil()}>
        <circleGeometry args={[pot.rTop * 0.92, 24]} />
      </mesh>
      <group ref={swayGroup}>
        <instancedMesh ref={leaves} args={[geometry, leafMat, spec.count]} castShadow />
        {kind === "monstera" && <instancedMesh ref={stems} args={[stemGeometry, mat.leafDark(), spec.count]} castShadow />}
      </group>
    </group>
  );
}
