/**
 * Desk with keyboard, mouse, steaming mug, succulent, profile photo frame (→ About), phone (→ Contact),
 * architect desk lamp (clickable) and an office chair.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { easing } from "maath";
import { useContent } from "../../content/ContentProvider";
import { useRoom } from "../../store/useRoom";
import { CHAIR, DESK, DESK_ITEMS } from "../layout";
import { palette } from "../palette";
import { canvasTexture, FONT_SANS, textureAspect, useImageTexture } from "../textures";
import { mat } from "../materials";
import { Interactive } from "../Interactive";
import { Plant } from "./parts/Plant";

type V3 = [number, number, number];
const TOP = DESK.topY;

/** Cylinder spanning two points. */
function Segment({ from, to, radius, material }: { from: V3; to: V3; radius: number; material: THREE.Material }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { position: a.add(b).multiplyScalar(0.5), quaternion: q, length: dir.length() };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion} material={material} castShadow>
      <cylinderGeometry args={[radius, radius, length, 10]} />
    </mesh>
  );
}

function Desk() {
  const [cx, , cz] = DESK.center;
  const [w, , d] = DESK.size;
  const metal = mat.blackMetal();
  return (
    <group>
      <RoundedBox args={[w, 0.036, d]} radius={0.01} smoothness={3} position={[cx, TOP - 0.018, cz]} material={mat.walnutTop()} castShadow receiveShadow />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[cx + sx * (w / 2 - 0.06), (TOP - 0.036) / 2, cz + sz * (d / 2 - 0.06)]} material={metal} castShadow receiveShadow>
          <boxGeometry args={[0.034, TOP - 0.036, 0.034]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.62, cz - d / 2 + 0.06]} material={metal}>
        <boxGeometry args={[w - 0.12, 0.03, 0.02]} />
      </mesh>
      {/* hanging drawer */}
      <RoundedBox args={[0.46, 0.11, 0.6]} radius={0.008} smoothness={2} position={[cx - 0.5, TOP - 0.036 - 0.055, cz + 0.02]} material={mat.walnut()} castShadow />
      <mesh position={[cx - 0.5, TOP - 0.09, cz + 0.33]} rotation-z={Math.PI / 2} material={mat.brass()}>
        <cylinderGeometry args={[0.006, 0.006, 0.12, 8]} />
      </mesh>
      {/* felt desk mat */}
      <RoundedBox args={[0.98, 0.004, 0.42]} radius={0.002} smoothness={2} position={[0.22, TOP + 0.002, -2.44]} material={mat.charcoal()} receiveShadow />
    </group>
  );
}

function Keyboard() {
  const keys = useRef<THREE.InstancedMesh>(null!);
  const [kx, , kz] = DESK_ITEMS.keyboard;
  const y = TOP + 0.004;
  const layout = useMemo(() => {
    const list: Array<{ x: number; z: number; w: number; accent: boolean }> = [];
    const pitch = 0.0275;
    for (let row = 0; row < 5; row++) {
      if (row === 4) {
        list.push({ x: -0.15, z: 0.05, w: 0.05, accent: false });
        list.push({ x: -0.095, z: 0.05, w: 0.035, accent: false });
        list.push({ x: 0, z: 0.05, w: 0.14, accent: false });
        list.push({ x: 0.095, z: 0.05, w: 0.035, accent: false });
        list.push({ x: 0.15, z: 0.05, w: 0.05, accent: true });
        continue;
      }
      for (let col = 0; col < 13; col++) {
        list.push({ x: -0.165 + col * pitch + (row % 2) * 0.006, z: -0.055 + row * pitch, w: 0.023, accent: row === 0 && col === 0 });
      }
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const dm = new THREE.Object3D();
    const cream = new THREE.Color("#e8e2d6");
    const accent = new THREE.Color(palette.mustard);
    layout.forEach((k, i) => {
      dm.position.set(k.x, 0, k.z);
      dm.scale.set(k.w, 1, 0.023);
      dm.updateMatrix();
      keys.current.setMatrixAt(i, dm.matrix);
      keys.current.setColorAt(i, k.accent ? accent : cream);
    });
    keys.current.instanceMatrix.needsUpdate = true;
    if (keys.current.instanceColor) keys.current.instanceColor.needsUpdate = true;
    keys.current.computeBoundingSphere();
  }, [layout]);

  return (
    <group position={[kx, y, kz]}>
      <RoundedBox args={[0.42, 0.014, 0.148]} radius={0.005} smoothness={2} position={[0, 0.007, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#9da2ab" metalness={0.6} roughness={0.38} />
      </RoundedBox>
      <instancedMesh ref={keys} args={[undefined, undefined, layout.length]} position={[0, 0.018, 0]} castShadow>
        <boxGeometry args={[1, 0.009, 1]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>
    </group>
  );
}

function smokeTexture() {
  return canvasTexture("steam", 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function Mug() {
  const [mx, , mz] = DESK_ITEMS.mug;
  const camera = useThree((s) => s.camera);
  const puffs = useRef<Array<THREE.Mesh | null>>([]);
  const materials = useMemo(
    () => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ map: smokeTexture(), transparent: true, depthWrite: false, opacity: 0 })),
    [],
  );
  useFrame((state) => {
    const reduced = useRoom.getState().reducedMotion;
    puffs.current.forEach((p, i) => {
      if (!p) return;
      const t = reduced ? 0.4 : (state.clock.elapsedTime * 0.28 + i / 3) % 1;
      p.position.set(Math.sin(t * 6 + i) * 0.012, 0.1 + t * 0.2, 0);
      p.scale.setScalar(0.04 + t * 0.07);
      p.quaternion.copy(camera.quaternion);
      materials[i].opacity = Math.sin(t * Math.PI) * 0.22;
    });
  });
  return (
    <group position={[mx, TOP, mz]}>
      <mesh position={[0, 0.047, 0]} castShadow>
        <cylinderGeometry args={[0.041, 0.037, 0.094, 28]} />
        <meshStandardMaterial color={palette.terracotta} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.088, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.036, 24]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.2} />
      </mesh>
      <mesh position={[0.046, 0.05, 0]} rotation-z={-Math.PI / 2}>
        <torusGeometry args={[0.024, 0.0055, 8, 18, Math.PI]} />
        <meshStandardMaterial color={palette.terracotta} roughness={0.32} />
      </mesh>
      {materials.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            puffs.current[i] = el;
          }}
          material={m}
        >
          <planeGeometry />
        </mesh>
      ))}
    </group>
  );
}

function PhotoFrame() {
  const { profile } = useContent();
  const tex = useImageTexture(profile.photoUrl);
  const [px, , pz] = DESK_ITEMS.photoFrame;
  const aspect = textureAspect(tex, 0.666);
  const ph = 0.15;
  const pw = Math.min(0.11, ph * aspect);
  return (
    <Interactive id="photo" onActivate={() => useRoom.getState().openMonitor("about")}>
      <group position={[px, TOP, pz]} rotation={[0, 0.3, 0]}>
        <group position={[0, 0.098, 0]} rotation-x={-0.12}>
          <RoundedBox args={[0.14, 0.19, 0.014]} radius={0.004} smoothness={2} material={mat.walnut()} castShadow />
          <mesh position={[0, 0, 0.0075]} material={mat.paper()}>
            <planeGeometry args={[0.122, 0.172]} />
          </mesh>
          <mesh position={[0, 0, 0.008]}>
            <planeGeometry args={[pw, ph]} />
            {tex ? <meshStandardMaterial key="map" map={tex} roughness={0.6} /> : <meshStandardMaterial key="plain" color="#b9b1a3" />}
          </mesh>
        </group>
        <mesh position={[0, 0.07, -0.04]} rotation-x={0.35} material={mat.walnut()}>
          <boxGeometry args={[0.03, 0.14, 0.008]} />
        </mesh>
      </group>
    </Interactive>
  );
}

function phoneTexture() {
  return canvasTexture("phone-screen", 256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1a2340");
    g.addColorStop(1, "#3a1f3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(236,228,212,0.95)";
    ctx.textAlign = "center";
    ctx.font = `300 72px ${FONT_SANS}`;
    ctx.fillText("21:47", w / 2, 130);
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(236,228,212,0.6)";
    ctx.fillText("Tuesday, Jakarta", w / 2, 165);
    // notification card
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(20, 230, w - 40, 92, 18);
    ctx.fill();
    ctx.fillStyle = "#e8b86d";
    ctx.beginPath();
    ctx.arc(52, 262, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(236,228,212,0.95)";
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText("New message", 76, 268);
    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(236,228,212,0.7)";
    ctx.fillText("Let's build something", 40, 302);
  });
}

function Phone() {
  const [x, , z] = DESK_ITEMS.phone;
  const screen = useMemo(() => new THREE.MeshBasicMaterial({ map: phoneTexture(), toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) }), []);
  return (
    <Interactive id="phone" onActivate={() => useRoom.getState().openContact()}>
      <group position={[x, TOP + 0.005, z]} rotation-y={0.38}>
        <RoundedBox args={[0.074, 0.008, 0.152]} radius={0.0035} smoothness={2} castShadow>
          <meshStandardMaterial color="#0b0c10" roughness={0.15} metalness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0.0042, 0]} rotation-x={-Math.PI / 2} material={screen}>
          <planeGeometry args={[0.067, 0.142]} />
        </mesh>
      </group>
    </Interactive>
  );
}

function DeskLamp() {
  const [bx, , bz] = DESK_ITEMS.deskLamp;
  const spot = useRef<THREE.SpotLight>(null!);
  const st = useMemo(() => ({ on: 1 }), []);
  const base: V3 = [bx, TOP + 0.02, bz];
  const elbow: V3 = [bx - 0.05, TOP + 0.42, bz + 0.06];
  const head: V3 = [bx - 0.24, TOP + 0.46, bz + 0.28];
  const aim = new THREE.Vector3(0.32, TOP, -2.44);
  const shadeQ = useMemo(() => {
    const dir = aim.clone().sub(new THREE.Vector3(...head)).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.copy(aim);
    return o;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bulb = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.lampWarm).multiplyScalar(4), toneMapped: false }), []);
  const warm = useMemo(() => new THREE.Color(palette.lampWarm), []);
  const inner = useMemo(() => new THREE.MeshStandardMaterial({ color: palette.brass, metalness: 0.8, roughness: 0.3, side: THREE.BackSide }), []);

  useFrame((_, delta) => {
    const s = useRoom.getState();
    easing.damp(st, "on", s.deskLampOn ? 1 : 0, s.reducedMotion ? 0.03 : 0.1, Math.min(delta, 0.1));
    spot.current.intensity = 13 * st.on;
    bulb.color.copy(warm).multiplyScalar(0.1 + 4 * st.on);
  });

  const metal = mat.blackMetal();
  const brass = mat.brass();
  return (
    <Interactive id="deskLamp" onActivate={() => useRoom.getState().toggleDeskLamp()}>
      <group>
        <mesh position={[bx, TOP + 0.01, bz]} material={metal} castShadow>
          <cylinderGeometry args={[0.07, 0.078, 0.02, 32]} />
        </mesh>
        <Segment from={base} to={elbow} radius={0.008} material={metal} />
        <Segment from={elbow} to={head} radius={0.007} material={metal} />
        <mesh position={elbow} material={brass}>
          <sphereGeometry args={[0.016, 12, 10]} />
        </mesh>
        <group position={head} quaternion={shadeQ}>
          <mesh position={[0, -0.04, 0]} material={metal} castShadow>
            <cylinderGeometry args={[0.025, 0.068, 0.1, 28, 1, true]} />
          </mesh>
          <mesh position={[0, -0.04, 0]} material={inner}>
            <cylinderGeometry args={[0.025, 0.068, 0.1, 28, 1, true]} />
          </mesh>
          <mesh position={[0, 0.012, 0]} material={metal}>
            <sphereGeometry args={[0.026, 14, 10]} />
          </mesh>
          <mesh position={[0, -0.05, 0]} material={bulb}>
            <sphereGeometry args={[0.02, 12, 10]} />
          </mesh>
        </group>
        <spotLight ref={spot} position={head} target={target} angle={0.72} penumbra={0.65} decay={2} color={palette.lampWarm} intensity={12} />
        <primitive object={target} />
      </group>
    </Interactive>
  );
}

function Chair() {
  const metal = mat.blackMetal();
  const fabric = mat.charcoal();
  return (
    <group position={CHAIR.position} rotation-y={CHAIR.rotationY}>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation-y={a}>
            <mesh position={[0, 0.07, 0.15]} rotation-x={0.08} material={metal} castShadow>
              <boxGeometry args={[0.04, 0.025, 0.3]} />
            </mesh>
            <mesh position={[0, 0.025, 0.29]} material={mat.plastic()}>
              <sphereGeometry args={[0.024, 10, 8]} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.25, 0]} material={mat.chrome()} castShadow>
        <cylinderGeometry args={[0.022, 0.026, 0.34, 14]} />
      </mesh>
      <mesh position={[0, 0.41, 0]} material={metal}>
        <boxGeometry args={[0.22, 0.04, 0.22]} />
      </mesh>
      <RoundedBox args={[0.5, 0.075, 0.48]} radius={0.032} smoothness={3} position={[0, 0.465, 0]} material={fabric} castShadow receiveShadow />
      <mesh position={[0, 0.55, 0.235]} rotation-x={0.12} material={metal}>
        <boxGeometry args={[0.05, 0.2, 0.025]} />
      </mesh>
      <RoundedBox args={[0.46, 0.44, 0.06]} radius={0.03} smoothness={3} position={[0, 0.77, 0.26]} rotation-x={0.12} material={fabric} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.265, 0.58, 0.02]} material={metal}>
            <boxGeometry args={[0.025, 0.2, 0.03]} />
          </mesh>
          <RoundedBox args={[0.055, 0.024, 0.24]} radius={0.01} smoothness={2} position={[s * 0.265, 0.69, 0.02]} material={mat.plastic()} castShadow />
        </group>
      ))}
    </group>
  );
}

export function DeskSetup() {
  return (
    <group>
      <Desk />
      <Keyboard />
      <mesh position={[DESK_ITEMS.mouse[0], TOP + 0.016, DESK_ITEMS.mouse[2]]} scale={[0.032, 0.016, 0.055]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#2a2d35" roughness={0.45} />
      </mesh>
      <Mug />
      <group position={[DESK_ITEMS.plant[0], TOP, DESK_ITEMS.plant[2]]}>
        <Plant kind="succulent" seed={5} scale={1.25} potMaterial="cream" sway={false} />
      </group>
      <PhotoFrame />
      <Phone />
      <DeskLamp />
      <Chair />
    </group>
  );
}
