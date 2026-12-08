/**
 * Wardrobe ("lemari") holding one box per project. Clicking it swings the doors open and lights the interior;
 * every box then becomes clickable and the selected one slides out while the projects panel shows its details.
 * Empty slots get folded textiles / storage boxes so the wardrobe never looks bare.
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useContent } from "../../content/ContentProvider";
import { loc } from "../../content/localize";
import type { Lang, Project } from "../../content/types";
import { useLang } from "../../i18n/LanguageProvider";
import { useRoom } from "../../store/useRoom";
import { PROJECT_SLOTS, WARDROBE, type Vec3 } from "../layout";
import { palette } from "../palette";
import { FONT_SANS, FONT_SERIF, rng, textureAspect, useImageTexture, useLabelTexture } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";

const [CX, , CZ] = WARDROBE.center;
const [W, , D] = WARDROBE.size;
const X0 = CX - W / 2;
const X1 = CX + W / 2;
const BACK = CZ - D / 2;
const FRONT = WARDROBE.frontZ;
const T = 0.025;
const BODY_TOP = 2.24;
const PLINTH = 0.1;
const DOOR_BOTTOM = 0.12;
const DOOR_H = BODY_TOP - DOOR_BOTTOM;
const DOOR_W = WARDROBE.doorWidth - 0.003;
const DOOR_T = 0.025;
const INNER_W = W - 2 * T;
const [BW, BH, BD] = WARDROBE.boxSize;

let kraftMat: THREE.MeshStandardMaterial | null = null;
const kraft = () => (kraftMat ??= new THREE.MeshStandardMaterial({ color: "#c09466", roughness: 0.92 }));
const FINISHES = [kraft, mat.linen, mat.walnut];
const FABRICS = [mat.linen, mat.cream, mat.mustard, mat.sage, mat.terracotta, mat.navy, mat.charcoal];

/** Shared smoothed door state (0 closed → 1 open), driven once per frame by <Wardrobe>. */
const doorState = { open: 0 };

function DoorLeaf({ side }: { side: "left" | "right" }) {
  const pivot = useRef<THREE.Group>(null!);
  const dir = side === "left" ? 1 : -1;
  const hingeX = side === "left" ? WARDROBE.leftHingeX : WARDROBE.rightHingeX;
  const openAngle = side === "left" ? WARDROBE.leftDoorOpen : WARDROBE.rightDoorOpen;
  useFrame(() => {
    const t = doorState.open;
    pivot.current.rotation.y = openAngle * t * t * (3 - 2 * t);
  });
  const cx = (dir * DOOR_W) / 2;
  const panelW = DOOR_W - 0.15;
  return (
    <group ref={pivot} position={[hingeX, 0, FRONT + DOOR_T / 2]}>
      <RoundedBox args={[DOOR_W, DOOR_H, DOOR_T]} radius={0.006} smoothness={2} position={[cx, DOOR_BOTTOM + DOOR_H / 2, 0]} material={mat.creamPaint()} castShadow receiveShadow />
      {[
        [1.6, 1.08],
        [0.57, 0.7],
      ].map(([y, h]) => (
        <RoundedBox key={y} args={[panelW, h, 0.012]} radius={0.005} smoothness={2} position={[cx, y, DOOR_T / 2 + 0.004]} material={mat.creamPaint()} castShadow />
      ))}
      <group position={[dir * (DOOR_W - 0.06), 1.12, DOOR_T / 2 + 0.032]}>
        <mesh material={mat.brass()} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.34, 12]} />
        </mesh>
        {[-0.13, 0.13].map((y) => (
          <mesh key={y} position={[0, y, -0.016]} rotation-x={Math.PI / 2} material={mat.brass()}>
            <cylinderGeometry args={[0.005, 0.005, 0.032, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Carcass() {
  const sides = useMemo(() => {
    const c = mat.creamPaint();
    const i = mat.interior();
    // box face order: +x, -x, +y, -y, +z, -z
    return { left: [i, c, c, c, c, c], right: [c, i, c, c, c, c], top: [c, c, c, i, c, c] };
  }, []);
  const innerDepth = FRONT - BACK - 0.012;
  return (
    <group>
      <mesh position={[X0 + T / 2, BODY_TOP / 2, CZ]} material={sides.left} castShadow receiveShadow>
        <boxGeometry args={[T, BODY_TOP, D]} />
      </mesh>
      <mesh position={[X1 - T / 2, BODY_TOP / 2, CZ]} material={sides.right} castShadow receiveShadow>
        <boxGeometry args={[T, BODY_TOP, D]} />
      </mesh>
      <mesh position={[CX, BODY_TOP - T / 2, CZ]} material={sides.top} castShadow receiveShadow>
        <boxGeometry args={[W, T, D]} />
      </mesh>
      <RoundedBox args={[W + 0.04, 0.04, D + 0.035]} radius={0.008} smoothness={2} position={[CX, BODY_TOP + 0.02, CZ + 0.0175]} material={mat.creamPaint()} castShadow receiveShadow />
      <mesh position={[CX, PLINTH / 2, FRONT - 0.035]} material={mat.walnutDark()}>
        <boxGeometry args={[W - 0.02, PLINTH, 0.02]} />
      </mesh>
      <mesh position={[CX, PLINTH + 0.01, CZ + 0.006]} material={mat.interior()} receiveShadow>
        <boxGeometry args={[INNER_W, 0.02, D - 0.012]} />
      </mesh>
      <mesh position={[CX, (BODY_TOP + PLINTH) / 2, BACK + 0.006]} material={mat.interior()} receiveShadow>
        <boxGeometry args={[INNER_W, BODY_TOP - PLINTH, 0.012]} />
      </mesh>
      {WARDROBE.shelvesY.map((y) => (
        <mesh key={y} position={[CX, y - 0.01, BACK + 0.012 + innerDepth / 2 - 0.01]} material={mat.interior()} castShadow receiveShadow>
          <boxGeometry args={[INNER_W, 0.02, innerDepth - 0.02]} />
        </mesh>
      ))}
    </group>
  );
}

function ProjectBox({ project, slot, index, open, lang }: { project: Project; slot: Vec3; index: number; open: boolean; lang: Lang }) {
  const group = useRef<THREE.Group>(null!);
  const tex = useImageTexture(project.image);
  const aspect = textureAspect(tex, 1.6);
  const maxW = BW - 0.08;
  const maxH = 0.17;
  const iw = aspect > maxW / maxH ? maxW : maxH * aspect;
  const ih = aspect > maxW / maxH ? maxW / aspect : maxH;
  const label = useLabelTexture({
    text: loc(project.title, lang),
    width: 512,
    height: 80,
    fg: "#2a2116",
    bg: palette.paper,
    font: FONT_SANS,
    fontSize: 34,
    padding: 14,
  });
  const id = `project:${project.id}` as const;
  const finish = FINISHES[index % FINISHES.length]();
  useFrame((_, delta) => {
    const s = useRoom.getState();
    const out = s.wardrobeOpen ? (s.selectedProjectId === project.id ? 0.14 : s.hovered === id ? 0.04 : 0) : 0;
    easing.damp(group.current.position, "z", slot[2] + out, s.reducedMotion ? 0.02 : 0.16, Math.min(delta, 0.1));
  });
  const bodyH = BH - 0.03;
  return (
    <Interactive id={id} disabled={!open} onActivate={() => useRoom.getState().openWardrobe(project.id)}>
      <group ref={group} position={slot}>
        <RoundedBox args={[BW, bodyH, BD]} radius={0.006} smoothness={2} position={[0, bodyH / 2, 0]} material={finish} castShadow receiveShadow />
        <RoundedBox args={[BW + 0.012, 0.045, BD + 0.012]} radius={0.006} smoothness={2} position={[0, BH - 0.0225, 0]} material={finish} castShadow />
        <mesh position={[0, 0.17, BD / 2 + 0.003]} material={mat.brass()}>
          <boxGeometry args={[iw + 0.016, ih + 0.016, 0.006]} />
        </mesh>
        <mesh position={[0, 0.17, BD / 2 + 0.0065]}>
          <planeGeometry args={[iw, ih]} />
          {tex ? <meshBasicMaterial key="map" map={tex} color="#d9d9d9" /> : <meshStandardMaterial key="plain" color="#20242c" roughness={0.6} />}
        </mesh>
        <mesh position={[0, 0.047, BD / 2 + 0.002]}>
          <planeGeometry args={[BW - 0.1, 0.05]} />
          {label ? <meshStandardMaterial key="map" map={label} roughness={0.85} /> : <meshStandardMaterial key="plain" color={palette.paper} />}
        </mesh>
      </group>
    </Interactive>
  );
}

function FoldedStack({ slot, seed }: { slot: Vec3; seed: number }) {
  const items = useMemo(() => {
    const r = rng(seed);
    const n = 2 + Math.floor(r() * 3);
    let y = 0;
    return Array.from({ length: n }, () => {
      const h = 0.05 + r() * 0.03;
      const item = {
        y: y + h / 2,
        size: [0.34 + r() * 0.05, h, 0.3 + r() * 0.04] as Vec3,
        x: (r() - 0.5) * 0.03,
        rot: (r() - 0.5) * 0.1,
        m: FABRICS[Math.floor(r() * FABRICS.length)](),
      };
      y += h;
      return item;
    });
  }, [seed]);
  return (
    <group position={slot}>
      {items.map((it, i) => (
        <RoundedBox key={i} args={it.size} radius={Math.min(it.size[1] / 2 - 0.002, 0.02)} smoothness={3} position={[it.x, it.y, 0]} rotation-y={it.rot} material={it.m} castShadow receiveShadow />
      ))}
    </group>
  );
}

function StorageBox({ slot }: { slot: Vec3 }) {
  return (
    <group position={slot}>
      <RoundedBox args={[BW - 0.06, 0.2, BD - 0.06]} radius={0.005} smoothness={2} position={[0, 0.1, 0]} material={kraft()} castShadow receiveShadow />
      <RoundedBox args={[BW - 0.048, 0.035, BD - 0.048]} radius={0.005} smoothness={2} position={[0, 0.2, 0]} material={kraft()} castShadow />
      <mesh position={[0, 0.1, (BD - 0.06) / 2 + 0.001]} material={mat.paper()}>
        <planeGeometry args={[0.12, 0.05]} />
      </mesh>
    </group>
  );
}

function ComingSoon({ lang }: { lang: Lang }) {
  const label = useLabelTexture({
    text: lang === "id" ? "Segera hadir" : "Coming soon",
    width: 512,
    height: 256,
    fg: "#2a2116",
    bg: palette.cream,
    font: FONT_SERIF,
    fontSize: 72,
  });
  const [x, y, z] = PROJECT_SLOTS[1];
  return (
    <mesh position={[x, y + 0.13, z + 0.05]} rotation-x={-0.08}>
      <planeGeometry args={[0.46, 0.23]} />
      {label ? <meshStandardMaterial key="map" map={label} roughness={0.8} /> : <meshStandardMaterial key="plain" color={palette.cream} />}
    </mesh>
  );
}

function Baskets() {
  return (
    <group>
      {[
        [2.03, mat.linen()],
        [2.81, mat.charcoal()],
      ].map(([x, m], i) => (
        <group key={i} position={[x as number, PLINTH + 0.02, CZ + 0.02]}>
          <RoundedBox args={[0.62, 0.3, 0.44]} radius={0.02} smoothness={3} position={[0, 0.15, 0]} material={m as THREE.Material} castShadow receiveShadow />
          <mesh position={[0, 0.24, 0.222]} material={mat.walnutDark()}>
            <boxGeometry args={[0.1, 0.03, 0.008]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TopItems() {
  const y = BODY_TOP + 0.04;
  return (
    <group>
      <group position={[2.08, y, CZ + 0.02]} rotation-y={0.06}>
        <RoundedBox args={[0.62, 0.2, 0.42]} radius={0.025} smoothness={3} position={[0, 0.1, 0]} material={mat.walnutDark()} castShadow receiveShadow />
        {[-0.18, 0.18].map((lx) => (
          <mesh key={lx} position={[lx, 0.15, 0.212]} material={mat.brass()}>
            <boxGeometry args={[0.04, 0.03, 0.008]} />
          </mesh>
        ))}
        <mesh position={[0, 0.2, 0.12]} rotation-x={Math.PI / 2} material={mat.walnutDark()}>
          <torusGeometry args={[0.07, 0.012, 8, 20, Math.PI]} />
        </mesh>
      </group>
      <group position={[2.85, y, CZ + 0.02]}>
        <mesh position={[0, 0.11, 0]} material={mat.navy()} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.22, 32]} />
        </mesh>
        <mesh position={[0, 0.235, 0]} material={mat.cream()} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 32]} />
        </mesh>
      </group>
    </group>
  );
}

function InteriorLight() {
  const light = useRef<THREE.PointLight>(null!);
  const strip = useMemo(() => new THREE.MeshBasicMaterial({ color: palette.lampWarm, toneMapped: false }), []);
  const warm = useMemo(() => new THREE.Color(palette.lampWarm), []);
  useFrame(() => {
    const t = doorState.open;
    light.current.intensity = 2.6 * t;
    strip.color.copy(warm).multiplyScalar(0.06 + t * 2.6);
  });
  return (
    <group>
      <pointLight ref={light} position={[CX, 2.15, FRONT + 0.42]} color={palette.lampWarm} intensity={0} distance={2.6} decay={2} />
      <mesh position={[CX, BODY_TOP - T - 0.004, FRONT - 0.05]} material={strip}>
        <boxGeometry args={[INNER_W - 0.06, 0.006, 0.012]} />
      </mesh>
    </group>
  );
}

export function Wardrobe() {
  const { projects } = useContent();
  const { lang } = useLang();
  const open = useRoom((s) => s.wardrobeOpen);
  useFrame((_, delta) => {
    const s = useRoom.getState();
    easing.damp(doorState, "open", s.wardrobeOpen ? 1 : 0, s.reducedMotion ? 0.02 : 0.32, Math.min(delta, 0.1));
  });
  const shown = projects.slice(0, PROJECT_SLOTS.length);
  return (
    <group>
      <Interactive id="wardrobe" disabled={open} onActivate={() => useRoom.getState().openWardrobe()}>
        <group>
          <Carcass />
          <DoorLeaf side="left" />
          <DoorLeaf side="right" />
          <TopItems />
        </group>
      </Interactive>
      <InteriorLight />
      <Baskets />
      {shown.map((p, i) => (
        <ProjectBox key={p.id} project={p} slot={PROJECT_SLOTS[i]} index={i} open={open} lang={lang} />
      ))}
      {PROJECT_SLOTS.slice(shown.length).map((slot, i) =>
        shown.length === 0 && i === 1 ? null : (i + shown.length) % 2 === 0 ? <FoldedStack key={i} slot={slot} seed={40 + i} /> : <StorageBox key={i} slot={slot} />,
      )}
      {shown.length === 0 && <ComingSoon lang={lang} />}
    </group>
  );
}
