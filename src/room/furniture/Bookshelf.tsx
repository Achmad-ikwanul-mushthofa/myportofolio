/**
 * Floating walnut shelf above the desk: one book per skill (spine label = skill name, live from the CMS),
 * a brass bookend, a trailing plant and a warm neon "</>" sign above.
 */
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useContent } from "../../content/ContentProvider";
import type { Skill } from "../../content/types";
import { useRoom } from "../../store/useRoom";
import { SHELF } from "../layout";
import { palette } from "../palette";
import { canvasTexture, FONT_SERIF, rng, useLabelTexture } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";
import { Plant } from "./parts/Plant";

const SPINES = ["#2f4a3a", "#6e2a2a", "#22314f", "#b8872f", "#e6dcc8", "#4a5566", "#a4563c", "#3d2f4f", "#1f3b3f"];
const LIGHT_SPINES = new Set(["#b8872f", "#e6dcc8"]);
const SHELF_TOP = SHELF.center[1] + SHELF.size[1] / 2;
const SHELF_FRONT = SHELF.center[2] + SHELF.size[2] / 2;

interface BookSpec {
  skill: Skill;
  x: number;
  w: number;
  h: number;
  d: number;
  color: string;
  lean: number;
}

function Book({ spec }: { spec: BookSpec }) {
  const light = LIGHT_SPINES.has(spec.color);
  const label = useLabelTexture({
    text: spec.skill.name,
    width: 64,
    height: 512,
    vertical: true,
    fg: light ? "#2a2116" : "#e9cf9a",
    bg: spec.color,
    font: FONT_SERIF,
    fontSize: 34,
    padding: 30,
  });
  const cover = useMemo(() => new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.75 }), [spec.color]);
  return (
    <group position={[spec.x, SHELF_TOP, SHELF_FRONT - 0.02 - spec.d / 2]} rotation-z={spec.lean}>
      <RoundedBox args={[spec.w, spec.h, spec.d]} radius={0.004} smoothness={2} position={[0, spec.h / 2, 0]} material={cover} castShadow receiveShadow />
      <mesh position={[0, spec.h / 2, spec.d / 2 + 0.0006]}>
        <planeGeometry args={[spec.w * 0.9, spec.h * 0.94]} />
        {label ? <meshStandardMaterial key="map" map={label} roughness={0.7} /> : <meshStandardMaterial key="plain" color={spec.color} />}
      </mesh>
    </group>
  );
}

function neonGlowTexture() {
  return canvasTexture("neon-glow2", 256, 128, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, h / w);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, w / 2);
    g.addColorStop(0, "rgba(255,180,107,0.42)");
    g.addColorStop(0.45, "rgba(255,150,80,0.12)");
    g.addColorStop(1, "rgba(255,140,70,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function NeonSign() {
  const geos = useMemo(() => {
    const strokes: Array<Array<[number, number]>> = [
      [
        [-0.115, 0.068],
        [-0.195, 0],
        [-0.115, -0.068],
      ],
      [
        [0.034, 0.082],
        [-0.034, -0.082],
      ],
      [
        [0.115, 0.068],
        [0.195, 0],
        [0.115, -0.068],
      ],
    ];
    return strokes.map((pts) => {
      const path = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < pts.length - 1; i++) {
        path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i][0], pts[i][1], 0), new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], 0)));
      }
      return new THREE.TubeGeometry(path, 24, 0.0085, 8, false);
    });
  }, []);
  const m = useMemo(
    () => ({
      tube: new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.neon).multiplyScalar(3.2), toneMapped: false }),
      glow: new THREE.MeshBasicMaterial({ map: neonGlowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      plate: new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false }),
    }),
    [],
  );
  const [x, y, z] = SHELF.neon;
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0, 0.002]} material={m.glow}>
        <planeGeometry args={[1.1, 0.6]} />
      </mesh>
      <mesh position={[0, 0, 0.03]} material={m.plate}>
        <planeGeometry args={[0.5, 0.24]} />
      </mesh>
      {[
        [-0.22, 0.09],
        [0.22, 0.09],
        [-0.22, -0.09],
        [0.22, -0.09],
      ].map(([sx, sy], i) => (
        <mesh key={i} position={[sx, sy, 0.016]} rotation-x={Math.PI / 2} material={mat.brass()}>
          <cylinderGeometry args={[0.006, 0.006, 0.03, 8]} />
        </mesh>
      ))}
      <pointLight position={[0, -0.12, 0.25]} color={palette.neon} intensity={1.3} distance={1.9} decay={2} />
      <group position={[0, 0, 0.04]}>
        {geos.map((g, i) => (
          <mesh key={i} geometry={g} material={m.tube} />
        ))}
      </group>
    </group>
  );
}

export function Bookshelf() {
  const { skills } = useContent();
  const books = useMemo(() => {
    const r = rng(8);
    const list: BookSpec[] = [];
    let x = SHELF.center[0] - SHELF.size[0] / 2 + 0.118;
    const shown = skills.slice(0, 14);
    shown.forEach((skill, i) => {
      const w = 0.03 + r() * 0.022;
      const h = 0.19 + r() * 0.07;
      const d = 0.15 + r() * 0.04;
      const leaning = i === shown.length - 1 && shown.length > 3;
      x += w / 2 + 0.003 + (leaning ? 0.03 : 0);
      list.push({ skill, x, w, h, d, color: SPINES[(i * 4 + skill.name.length) % SPINES.length], lean: leaning ? -0.2 : 0 });
      x += w / 2;
    });
    return list;
  }, [skills]);

  const [sx, sy, sz] = SHELF.center;
  const [sw, sh, sd] = SHELF.size;
  return (
    <group>
      <Interactive id="bookshelf" onActivate={() => useRoom.getState().openSkills()}>
        <group>
          <RoundedBox args={[sw, sh, sd]} radius={0.006} smoothness={2} position={[sx, sy, sz]} material={mat.walnutTop()} castShadow receiveShadow />
          {[-0.5, 0.55].map((bx) => (
            <group key={bx} position={[sx + bx, sy - sh / 2, sz]}>
              <mesh position={[0, -0.06, -sd / 2 + 0.008]} material={mat.brass()}>
                <boxGeometry args={[0.02, 0.12, 0.012]} />
              </mesh>
              <mesh position={[0, -0.006, 0]} material={mat.brass()}>
                <boxGeometry args={[0.02, 0.008, sd - 0.02]} />
              </mesh>
            </group>
          ))}
          {books.map((b) => (
            <Book key={b.skill.id} spec={b} />
          ))}
          {/* bookend */}
          <group position={[SHELF.center[0] - SHELF.size[0] / 2 + 0.07, SHELF_TOP, SHELF_FRONT - 0.11]}>
            <mesh position={[0, 0.006, 0]} material={mat.brass()}>
              <boxGeometry args={[0.07, 0.012, 0.12]} />
            </mesh>
            <mesh position={[0.03, 0.08, 0]} material={mat.brass()} castShadow>
              <boxGeometry args={[0.012, 0.16, 0.12]} />
            </mesh>
          </group>
        </group>
      </Interactive>
      <group position={[SHELF.center[0] + SHELF.size[0] / 2 - 0.12, SHELF_TOP, SHELF.center[2] + 0.01]}>
        <Plant kind="trailing" seed={11} scale={1.2} potMaterial="cream" />
      </group>
      <NeonSign />
    </group>
  );
}
