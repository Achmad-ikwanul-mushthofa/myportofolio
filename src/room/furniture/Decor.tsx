/**
 * Room dressing: rug, reading corner (armchair, side table with a candle, floor lamp), plants,
 * an acoustic guitar leaning on the right wall, a framed city poster and a wall clock showing local time.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useContent } from "../../content/ContentProvider";
import { useRoom } from "../../store/useRoom";
import { ARMCHAIR, FLOOR_LAMP, GUITAR, PLANT_LEFT, PLANT_RIGHT, POSTER, RUG, WALL_CLOCK } from "../layout";
import { palette } from "../palette";
import { canvasTexture, FONT_SANS, FONT_SERIF, fontsReady, rng, rugTexture } from "../textures";
import { mat } from "../materials";
import { Plant } from "./parts/Plant";

const local = new Map<string, THREE.Material>();
function std(key: string, params: THREE.MeshStandardMaterialParameters) {
  let m = local.get(key);
  if (!m) local.set(key, (m = new THREE.MeshStandardMaterial(params)));
  return m as THREE.MeshStandardMaterial;
}
const leather = () => std("leather", { color: "#7a3f22", roughness: 0.46 });

function Rug() {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTexture(palette.rugBase, palette.rugAccent, palette.rugAccent2), color: "#bdb5a8", roughness: 1 }), []);
  const [x, y, z] = RUG.center;
  return (
    <mesh position={[x, y, z]} rotation-x={-Math.PI / 2} material={m} receiveShadow>
      <planeGeometry args={[RUG.size[0], RUG.size[1]]} />
    </mesh>
  );
}

function Armchair() {
  const legs = [
    [-0.33, 0.26],
    [0.33, 0.26],
    [-0.33, -0.26],
    [0.33, -0.26],
  ];
  return (
    <group position={ARMCHAIR.position} rotation-y={ARMCHAIR.rotationY}>
      {legs.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.15, z]} rotation={[z * 0.3, 0, -x * 0.3]} material={mat.walnut()} castShadow>
          <cylinderGeometry args={[0.022, 0.014, 0.31, 10]} />
        </mesh>
      ))}
      <RoundedBox args={[0.76, 0.05, 0.66]} radius={0.015} smoothness={2} position={[0, 0.315, 0]} material={mat.walnut()} castShadow receiveShadow />
      <RoundedBox args={[0.66, 0.13, 0.6]} radius={0.05} smoothness={3} position={[0, 0.4, 0.03]} material={leather()} castShadow receiveShadow />
      <group position={[0, 0.36, -0.3]} rotation-x={-0.2}>
        <RoundedBox args={[0.72, 0.58, 0.04]} radius={0.015} smoothness={2} position={[0, 0.3, -0.02]} material={mat.walnut()} castShadow />
        <RoundedBox args={[0.64, 0.5, 0.12]} radius={0.05} smoothness={3} position={[0, 0.33, 0.06]} material={leather()} castShadow receiveShadow />
      </group>
      {[-0.4, 0.4].map((x) => (
        <group key={x}>
          <RoundedBox args={[0.07, 0.035, 0.66]} radius={0.012} smoothness={2} position={[x, 0.6, 0.01]} material={mat.walnut()} castShadow />
          {[0.26, -0.24].map((z) => (
            <mesh key={z} position={[x, 0.46, z]} material={mat.walnut()}>
              <boxGeometry args={[0.035, 0.26, 0.035]} />
            </mesh>
          ))}
        </group>
      ))}
      <RoundedBox args={[0.36, 0.3, 0.1]} radius={0.045} smoothness={3} position={[0.12, 0.6, -0.13]} rotation={[-0.25, 0, 0.12]} material={mat.cream()} castShadow />
    </group>
  );
}

function Candle() {
  const flame = useRef<THREE.Mesh>(null!);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb45e").multiplyScalar(3), toneMapped: false }), []);
  useFrame(({ clock }) => {
    if (useRoom.getState().reducedMotion) return;
    const t = clock.elapsedTime;
    const f = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.06;
    flame.current.scale.set(1, f, 1);
  });
  return (
    <group>
      <mesh position={[0, 0.035, 0]} material={std("candleJar", { color: "#d9c7a8", roughness: 0.35 })} castShadow>
        <cylinderGeometry args={[0.034, 0.03, 0.07, 20]} />
      </mesh>
      <mesh ref={flame} position={[0, 0.082, 0]} material={m}>
        <sphereGeometry args={[0.008, 10, 8]} />
      </mesh>
    </group>
  );
}

function SideTable() {
  const r = Math.PI / 180;
  return (
    <group position={[-3.0, 0, 1.2]}>
      <mesh position={[0, 0.0125, 0]} material={mat.blackMetal()} receiveShadow>
        <cylinderGeometry args={[0.15, 0.16, 0.025, 28]} />
      </mesh>
      <mesh position={[0, 0.27, 0]} material={mat.brass()} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.5, 12]} />
      </mesh>
      <mesh position={[0, 0.525, 0]} material={mat.walnutTop()} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.03, 40]} />
      </mesh>
      <group position={[-0.04, 0.54, 0.02]} rotation-y={14 * r}>
        <mesh position={[0, 0.015, 0]} material={std("bookNavy", { color: "#22314f", roughness: 0.75 })} castShadow>
          <boxGeometry args={[0.2, 0.03, 0.14]} />
        </mesh>
        <mesh position={[0.01, 0.042, 0]} rotation-y={-22 * r} material={std("bookRust", { color: "#a4563c", roughness: 0.75 })} castShadow>
          <boxGeometry args={[0.17, 0.024, 0.12]} />
        </mesh>
      </group>
      <group position={[0.1, 0.54, -0.08]}>
        <Candle />
      </group>
    </group>
  );
}

function FloorLamp() {
  const shade = useMemo(() => {
    const m = (mat.linen() as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  return (
    <group position={FLOOR_LAMP.position}>
      <mesh position={[0, 0.012, 0]} material={mat.blackMetal()} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.16, 0.024, 28]} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={mat.brass()} castShadow>
        <cylinderGeometry args={[0.011, 0.011, 1.42, 10]} />
      </mesh>
      <mesh position={[0, 1.5, 0]} material={shade} castShadow>
        <cylinderGeometry args={[0.16, 0.21, 0.3, 32, 1, true]} />
      </mesh>
    </group>
  );
}

function guitarTopTexture() {
  const tex = canvasTexture("guitar-top", 264, 420, (ctx, w, h) => {
    ctx.fillStyle = "#2a1208";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h * 0.5);
    ctx.scale(1, 1.55);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 132);
    g.addColorStop(0, "#ebba70");
    g.addColorStop(0.5, "#d39444");
    g.addColorStop(0.8, "#8a4a1c");
    g.addColorStop(1, "#2a1208");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const r = rng(19);
    for (let i = 0; i < 46; i++) {
      const x = r() * w;
      ctx.strokeStyle = `rgba(70,35,12,${0.05 + r() * 0.07})`;
      ctx.lineWidth = 0.6 + r() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (r() - 0.5) * 6, h);
      ctx.stroke();
    }
  });
  // ExtrudeGeometry cap UVs are the shape's coordinates in meters: map x ∈ [-0.22, 0.22], y ∈ [-0.021, 0.679].
  tex.repeat.set(1 / 0.44, 1 / 0.7);
  tex.offset.set(0.5, 0.03);
  return tex;
}

function Guitar() {
  const parts = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.17, 0, 0.21, 0.12, 0.2, 0.22);
    s.bezierCurveTo(0.19, 0.3, 0.11, 0.32, 0.115, 0.38);
    s.bezierCurveTo(0.12, 0.44, 0.16, 0.47, 0.155, 0.54);
    s.bezierCurveTo(0.15, 0.62, 0.07, 0.65, 0, 0.65);
    s.bezierCurveTo(-0.07, 0.65, -0.15, 0.62, -0.155, 0.54);
    s.bezierCurveTo(-0.16, 0.47, -0.12, 0.44, -0.115, 0.38);
    s.bezierCurveTo(-0.11, 0.32, -0.19, 0.3, -0.2, 0.22);
    s.bezierCurveTo(-0.21, 0.12, -0.17, 0, 0, 0);
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 });
    const top = new THREE.MeshStandardMaterial({ map: guitarTopTexture(), roughness: 0.28 });
    const side = new THREE.MeshStandardMaterial({ color: "#3a1c10", roughness: 0.32 });
    const dark = new THREE.MeshStandardMaterial({ color: "#1d140e", roughness: 0.5 });
    const hole = new THREE.MeshBasicMaterial({ color: "#070403" });
    const strings = Array.from({ length: 6 }, (_, i) => {
      const k = i / 5 - 0.5;
      const x0 = k * 0.054;
      const x1 = k * 0.04;
      const y0 = 0.165;
      const y1 = 0.93;
      const len = Math.hypot(x1 - x0, y1 - y0);
      return { pos: [(x0 + x1) / 2, (y0 + y1) / 2, 0.098] as [number, number, number], len, rot: -Math.atan2(x1 - x0, y1 - y0) };
    });
    return { body, mats: [top, side], dark, hole, strings };
  }, []);
  const [gx, , gz] = GUITAR.position;
  return (
    <group position={[gx, 0.008, gz]} rotation={[-0.22, -Math.PI / 2, 0, "YXZ"]}>
      <mesh geometry={parts.body} material={parts.mats} castShadow receiveShadow />
      <mesh position={[0, 0.36, 0.0868]} material={parts.hole}>
        <circleGeometry args={[0.042, 32]} />
      </mesh>
      <mesh position={[0, 0.36, 0.0867]} material={mat.paper()}>
        <ringGeometry args={[0.047, 0.056, 40]} />
      </mesh>
      <mesh position={[0, 0.16, 0.09]} material={parts.dark} castShadow>
        <boxGeometry args={[0.12, 0.022, 0.008]} />
      </mesh>
      <mesh position={[0, 0.77, 0.072]} material={mat.walnut()} castShadow>
        <boxGeometry args={[0.046, 0.34, 0.024]} />
      </mesh>
      <mesh position={[0, 0.745, 0.091]} material={parts.dark}>
        <boxGeometry args={[0.05, 0.37, 0.008]} />
      </mesh>
      <group position={[0, 0.93, 0.08]} rotation-x={-0.25}>
        <mesh position={[0, 0.085, -0.008]} material={parts.dark} castShadow>
          <boxGeometry args={[0.075, 0.17, 0.02]} />
        </mesh>
        {[0, 1, 2].flatMap((i) =>
          [-1, 1].map((sx) => (
            <mesh key={`${i}${sx}`} position={[sx * 0.05, 0.04 + i * 0.045, -0.008]} rotation-z={Math.PI / 2} material={mat.chrome()}>
              <cylinderGeometry args={[0.006, 0.006, 0.03, 8]} />
            </mesh>
          )),
        )}
      </group>
      {parts.strings.map((st, i) => (
        <mesh key={i} position={st.pos} rotation-z={st.rot} material={mat.chrome()}>
          <boxGeometry args={[0.0012, st.len, 0.0012]} />
        </mesh>
      ))}
    </group>
  );
}

function Poster() {
  const { profile } = useContent();
  const [city, country] = useMemo(() => {
    const parts = profile.location.split(",").map((s) => s.trim()).filter(Boolean);
    return [(parts[0] ?? "").toUpperCase(), (parts[1] ?? "").toUpperCase()];
  }, [profile.location]);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    fontsReady().then(() => {
      if (!alive) return;
      setTex(
        canvasTexture(`poster-${city}-${country}`, 1120, 720, (ctx, w, h) => {
          const sky = ctx.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, "#0a1230");
          sky.addColorStop(0.7, "#24365e");
          sky.addColorStop(1, "#3a2f4a");
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);
          const r = rng(31);
          for (let i = 0; i < 140; i++) {
            ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`;
            ctx.fillRect(r() * w, r() * h * 0.6, 1.5, 1.5);
          }
          const glow = ctx.createRadialGradient(820, 190, 20, 820, 190, 200);
          glow.addColorStop(0, "rgba(243,246,255,0.45)");
          glow.addColorStop(1, "rgba(243,246,255,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "#f3eedf";
          ctx.beginPath();
          ctx.arc(820, 190, 62, 0, Math.PI * 2);
          ctx.fill();
          let x = 0;
          while (x < w) {
            const bw = 34 + r() * 70;
            const bh = 90 + r() * 230 + (Math.abs(x - w * 0.55) < 90 ? 140 : 0);
            ctx.fillStyle = "#0b0f1e";
            ctx.fillRect(x, h - bh, bw, bh);
            for (let wy = h - bh + 12; wy < h - 10; wy += 16) {
              for (let wx = x + 7; wx < x + bw - 8; wx += 12) {
                if (r() < 0.22) {
                  ctx.fillStyle = r() < 0.8 ? "rgba(255,206,130,0.85)" : "rgba(160,200,255,0.8)";
                  ctx.fillRect(wx, wy, 5, 7);
                }
              }
            }
            x += bw + 2;
          }
          ctx.textAlign = "left";
          ctx.fillStyle = "#e8b86d";
          ctx.font = `italic 120px ${FONT_SERIF}`;
          ctx.fillText(city, 70, 170);
          ctx.fillStyle = "rgba(236,228,212,0.85)";
          ctx.font = `600 26px ${FONT_SANS}`;
          ctx.fillText(country ? `${country}  ·  AFTER HOURS` : "AFTER HOURS", 76, 220);
        }),
      );
    });
    return () => {
      alive = false;
    };
  }, [city, country]);
  const [pw, ph] = POSTER.size;
  return (
    <group position={POSTER.center} rotation-y={-Math.PI / 2}>
      <RoundedBox args={[pw, ph, 0.03]} radius={0.006} smoothness={2} position={[0, 0, 0.0]} material={mat.walnutDark()} castShadow />
      <mesh position={[0, 0, 0.0155]} material={mat.paper()}>
        <planeGeometry args={[pw - 0.06, ph - 0.06]} />
      </mesh>
      <mesh position={[0, 0, 0.0162]}>
        <planeGeometry args={[pw - 0.16, ph - 0.16]} />
        {tex ? <meshStandardMaterial key="map" map={tex} roughness={0.7} /> : <meshStandardMaterial key="plain" color="#141c33" roughness={0.7} />}
      </mesh>
    </group>
  );
}

function WallClock() {
  const hour = useRef<THREE.Group>(null!);
  const minute = useRef<THREE.Group>(null!);
  const second = useRef<THREE.Group>(null!);
  const tz = useMemo(() => new Date().getTimezoneOffset() * 60000, []);
  useFrame(() => {
    const t = (Date.now() - tz) / 1000;
    const s = Math.floor(t % 60);
    const m = (t / 60) % 60;
    const h = (t / 3600) % 12;
    second.current.rotation.z = (-s / 60) * Math.PI * 2;
    minute.current.rotation.z = (-m / 60) * Math.PI * 2;
    hour.current.rotation.z = (-h / 12) * Math.PI * 2;
  });
  const R = WALL_CLOCK.radius;
  const hand = (len: number, w: number, material: THREE.Material, z: number) => (
    <mesh position={[0, len / 2 - 0.02, z]} material={material}>
      <boxGeometry args={[w, len, 0.003]} />
    </mesh>
  );
  return (
    <group position={WALL_CLOCK.center} rotation-y={-Math.PI / 2}>
      <mesh position={[0, 0, 0.012]} rotation-x={Math.PI / 2} material={mat.ceramic()} castShadow>
        <cylinderGeometry args={[R, R, 0.024, 48]} />
      </mesh>
      <mesh position={[0, 0, 0.022]} material={mat.brass()}>
        <torusGeometry args={[R, 0.012, 10, 56]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const long = i % 3 === 0;
        return (
          <mesh key={i} position={[Math.sin(a) * R * 0.82, Math.cos(a) * R * 0.82, 0.0245]} rotation-z={-a} material={mat.blackMetal()}>
            <boxGeometry args={[long ? 0.008 : 0.004, long ? 0.03 : 0.018, 0.002]} />
          </mesh>
        );
      })}
      <group ref={hour}>{hand(0.1, 0.011, mat.blackMetal(), 0.027)}</group>
      <group ref={minute}>{hand(0.15, 0.007, mat.blackMetal(), 0.029)}</group>
      <group ref={second}>{hand(0.17, 0.0025, std("clockRed", { color: "#b8432f", roughness: 0.5 }), 0.031)}</group>
      <mesh position={[0, 0, 0.033]} rotation-x={Math.PI / 2} material={mat.brass()}>
        <cylinderGeometry args={[0.009, 0.009, 0.006, 16]} />
      </mesh>
    </group>
  );
}

export function Decor() {
  return (
    <group>
      <Rug />
      <Armchair />
      <SideTable />
      <FloorLamp />
      <group position={PLANT_LEFT.position}>
        <Plant kind="monstera" seed={21} />
      </group>
      <group position={PLANT_RIGHT.position}>
        <Plant kind="snake" seed={9} potMaterial="cream" />
      </group>
      <Guitar />
      <Poster />
      <WallClock />
    </group>
  );
}
